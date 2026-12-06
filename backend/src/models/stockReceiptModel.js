const { randomUUID } = require("node:crypto");
const db = require("../config/db");

class StockReceipt {
  static async getAvailableProducts() {
    const [rows] = await db.query(
      `SELECT
          p.id AS product_id,
          p.name AS product_name,
          p.description AS product_description,
          p.brand_id,
          b.name AS brand_name,
          p.category_id,
          c.name AS category_name,
          pv.id AS variant_id,
          pv.sku,
          pv.ram,
          pv.storage,
          pv.color,
          pv.price,
          COALESCE(i.quantity, 0) AS stock
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       JOIN categories c ON c.id = p.category_id
       JOIN product_variants pv ON pv.product_id = p.id
       LEFT JOIN inventories i ON i.variant_id = pv.id
       WHERE p.is_active = 1
       ORDER BY p.name, pv.sku`,
    );
    return rows;
  }

  static async list(user) {
    const isAdmin = Number(user.role_id) === 1;
    const [rows] = await db.query(
      `SELECT
          sr.id,
          sr.code,
          sr.created_by,
          sr.assigned_to,
          sr.note,
          sr.status,
          sr.verified_by,
          sr.verified_at,
          sr.created_at,
          u.username AS created_by_name,
          assigned.username AS assigned_to_name,
          COUNT(sri.id) AS item_count,
          COALESCE(SUM(sri.quantity), 0) AS total_quantity
       FROM stock_receipts sr
       JOIN users u ON u.id = sr.created_by
       LEFT JOIN users assigned ON assigned.id = sr.assigned_to
       LEFT JOIN stock_receipt_items sri ON sri.receipt_id = sr.id
       ${isAdmin ? "" : "WHERE sr.assigned_to = ?"}
       GROUP BY sr.id, u.username, assigned.username
       ORDER BY sr.created_at DESC, sr.id DESC`,
      isAdmin ? [] : [user.id],
    );
    return rows;
  }

  static async getById(id, user) {
    const isAdmin = Number(user.role_id) === 1;
    const [receipts] = await db.query(
      `SELECT
          sr.id,
          sr.code,
          sr.created_by,
          sr.assigned_to,
          sr.note,
          sr.status,
          sr.verified_by,
          sr.verified_at,
          sr.created_at,
          u.username AS created_by_name,
          assigned.username AS assigned_to_name
       FROM stock_receipts sr
       JOIN users u ON u.id = sr.created_by
       LEFT JOIN users assigned ON assigned.id = sr.assigned_to
       WHERE sr.id = ?
         ${isAdmin ? "" : "AND sr.assigned_to = ?"}
       LIMIT 1`,
      isAdmin ? [id] : [id, user.id],
    );

    if (!receipts.length) return null;

    const [items] = await db.query(
      `SELECT
          sri.id,
          sri.variant_id,
          sri.quantity,
          sri.import_price,
          pv.sku,
          pv.ram,
          pv.storage,
          pv.color,
          p.id AS product_id,
          p.name AS product_name,
          sri.specifications_json
       FROM stock_receipt_items sri
       JOIN product_variants pv ON pv.id = sri.variant_id
       JOIN products p ON p.id = pv.product_id
       WHERE sri.receipt_id = ?
       ORDER BY sri.id`,
      [id],
    );

    const variantIds = items.map((item) => item.variant_id);
    const [specifications] = variantIds.length
      ? await db.query(
          `SELECT
              variant_id,
              group_name,
              name,
              value_text,
              unit,
              is_filterable,
              sort_order
           FROM product_variant_specs
           WHERE variant_id IN (?)
           ORDER BY sort_order, id`,
          [variantIds],
        )
      : [[]];
    return {
      ...receipts[0],
      items: items.map((item) => {
        const { specifications_json: specificationsJson, ...receiptItem } =
          item;
        const currentSpecifications = specifications
          .filter(
            (specification) =>
              Number(specification.variant_id) === Number(item.variant_id),
          )
          .map(({ variant_id, ...specification }) => specification);
        return {
          ...receiptItem,
          specifications: specificationsJson
            ? JSON.parse(specificationsJson)
            : currentSpecifications,
        };
      }),
    };
  }

  static async assertAssignedStaff(connection, employeeId) {
    const [rows] = await connection.query(
      `SELECT u.id
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       WHERE u.id = ? AND ur.role_id = 3 AND u.is_active = 1
       FOR UPDATE`,
      [employeeId],
    );
    if (!rows.length) {
      const error = new Error(
        "Hãy chọn một nhân viên đang hoạt động để giao phiếu",
      );
      error.status = 400;
      throw error;
    }
  }

  static async insertVariant(connection, productId, variant) {
    const [existingSkus] = await connection.query(
      `SELECT id FROM product_variants WHERE sku = ? FOR UPDATE`,
      [variant.sku],
    );
    if (existingSkus.length) {
      const error = new Error(`SKU ${variant.sku} đã tồn tại`);
      error.status = 409;
      throw error;
    }

    const [variantResult] = await connection.query(
      `INSERT INTO product_variants (product_id, sku, ram, storage, color, price)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        productId,
        variant.sku,
        variant.ram || null,
        variant.storage || null,
        variant.color || null,
        variant.price,
      ],
    );
    const variantId = variantResult.insertId;
    await connection.query(
      `INSERT INTO inventories (variant_id, quantity) VALUES (?, 0)`,
      [variantId],
    );

    if (variant.specifications.length) {
      const values = variant.specifications.map((specification, index) => [
        variantId,
        specification.group_name,
        specification.name,
        specification.value_text,
        specification.unit || null,
        specification.is_filterable ? 1 : 0,
        index,
      ]);
      await connection.query(
        `INSERT INTO product_variant_specs
           (variant_id, group_name, name, value_text, unit, is_filterable, sort_order)
         VALUES ?`,
        [values],
      );
    }
    return variantId;
  }

  static async create(user, { note, assignedTo, items }) {
    const connection = await db.getConnection();
    const code = `PN-${randomUUID().replace(/-/g, "").slice(0, 20).toUpperCase()}`;
    try {
      await connection.beginTransaction();
      await this.assertAssignedStaff(connection, assignedTo);
      const existingVariantIds = items
        .filter((item) => item.kind === "existing")
        .map((item) => item.variant_id);
      if (existingVariantIds.length) {
        const [existingVariants] = await connection.query(
          `SELECT pv.id
           FROM product_variants pv
           JOIN products p ON p.id = pv.product_id
           WHERE pv.id IN (?) AND p.is_active = 1
           FOR UPDATE`,
          [existingVariantIds],
        );
        if (existingVariants.length !== existingVariantIds.length) {
          const error = new Error(
            "Một hoặc nhiều sản phẩm không tồn tại hoặc đã ngừng kinh doanh",
          );
          error.status = 400;
          throw error;
        }
      }

      const [receiptResult] = await connection.query(
        `INSERT INTO stock_receipts (code, created_by, assigned_to, note)
         VALUES (?, ?, ?, ?)`,
        [code, user.id, assignedTo, note || null],
      );
      for (const item of items) {
        let variantId = item.variant_id;
        if (item.kind === "new_variant") {
          const [products] = await connection.query(
            `SELECT id
             FROM products
             WHERE id = ? AND is_active = 1
             FOR UPDATE`,
            [item.product_id],
          );
          if (!products.length) {
            const error = new Error(
              "Sản phẩm để thêm SKU không tồn tại hoặc đã ngừng kinh doanh",
            );
            error.status = 400;
            throw error;
          }
          variantId = await this.insertVariant(
            connection,
            item.product_id,
            item.variant,
          );
        } else if (item.kind === "new_product") {
          const [brands] = await connection.query(
            `SELECT id FROM brands WHERE id = ?`,
            [item.product.brand_id],
          );
          const [categories] = await connection.query(
            `SELECT id FROM categories WHERE id = ?`,
            [item.product.category_id],
          );
          if (!brands.length || !categories.length) {
            const error = new Error("Thương hiệu hoặc danh mục không tồn tại");
            error.status = 400;
            throw error;
          }
          const [productResult] = await connection.query(
            `INSERT INTO products (brand_id, category_id, name, description)
             VALUES (?, ?, ?, ?)`,
            [
              item.product.brand_id,
              item.product.category_id,
              item.product.name,
              item.product.description || null,
            ],
          );
          variantId = await this.insertVariant(
            connection,
            productResult.insertId,
            item.variant,
          );
        }

        await connection.query(
          `INSERT INTO stock_receipt_items
             (receipt_id, variant_id, quantity, import_price)
           VALUES (?, ?, ?, ?)`,
          [receiptResult.insertId, variantId, item.quantity, item.import_price],
        );
      }

      await connection.commit();
      return {
        id: receiptResult.insertId,
        code,
        status: "pending",
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async updatePending(id, user, items) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const isAdmin = Number(user.role_id) === 1;
      const [receipts] = await connection.query(
        `SELECT id, assigned_to, status
         FROM stock_receipts
         WHERE id = ?
         ${isAdmin ? "" : "AND assigned_to = ?"}
         FOR UPDATE`,
        isAdmin ? [id] : [id, user.id],
      );
      if (!receipts.length) {
        const error = new Error("Không tìm thấy phiếu được giao");
        error.status = 404;
        throw error;
      }
      if (receipts[0].status !== "pending") {
        const error = new Error("Chỉ có thể cập nhật phiếu đang chờ");
        error.status = 409;
        throw error;
      }

      const [receiptItems] = await connection.query(
        `SELECT id, variant_id
         FROM stock_receipt_items
         WHERE receipt_id = ?
         FOR UPDATE`,
        [id],
      );
      const itemsById = new Map(
        items.map((item) => [Number(item.id), item]),
      );
      if (
        receiptItems.length !== items.length ||
        receiptItems.some((item) => !itemsById.has(Number(item.id)))
      ) {
        const error = new Error("Danh sách sản phẩm của phiếu không hợp lệ");
        error.status = 400;
        throw error;
      }
      for (const receiptItem of receiptItems) {
        const updatedItem = itemsById.get(Number(receiptItem.id));
        await connection.query(
          `UPDATE stock_receipt_items
           SET quantity = ?, specifications_json = ?
           WHERE id = ? AND receipt_id = ?`,
          [
            updatedItem.quantity,
            JSON.stringify(updatedItem.specifications),
            receiptItem.id,
            id,
          ],
        );
      }

      if (isAdmin) {
        await connection.query(
          `UPDATE stock_receipts
           SET verified_by = NULL, verified_at = NULL
           WHERE id = ?`,
          [id],
        );
      } else {
        await connection.query(
          `UPDATE stock_receipts
           SET verified_by = ?, verified_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [user.id, id],
        );
      }

      await connection.commit();
      return {
        id,
        status: "pending",
        verified_by: isAdmin ? null : user.id,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async complete(id, user) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const isAdmin = Number(user.role_id) === 1;
      const [receipts] = await connection.query(
        `SELECT id, assigned_to, verified_by, status
         FROM stock_receipts
         WHERE id = ?
         ${isAdmin ? "" : "AND assigned_to = ?"}
         FOR UPDATE`,
        isAdmin ? [id] : [id, user.id],
      );
      if (!receipts.length) {
        const error = new Error("Không tìm thấy phiếu nhập");
        error.status = 404;
        throw error;
      }
      if (receipts[0].status !== "pending") {
        const error = new Error("Chỉ có thể hoàn tất phiếu nhập đang chờ");
        error.status = 409;
        throw error;
      }
      if (
        !isAdmin &&
        Number(receipts[0].verified_by) !== Number(user.id)
      ) {
        const error = new Error(
          "Hãy lưu xác nhận số lượng và thông số trước khi hoàn tất phiếu",
        );
        error.status = 409;
        throw error;
      }

      const [items] = await connection.query(
        `SELECT variant_id, quantity, specifications_json
         FROM stock_receipt_items
         WHERE receipt_id = ?
         FOR UPDATE`,
        [id],
      );
      if (!items.length) {
        const error = new Error("Phiếu nhập không có sản phẩm");
        error.status = 400;
        throw error;
      }

      const variantIds = items.map((item) => item.variant_id);
      const [inventories] = await connection.query(
        `SELECT pv.id, COALESCE(i.quantity, 0) AS quantity
         FROM product_variants pv
         LEFT JOIN inventories i ON i.variant_id = pv.id
         WHERE pv.id IN (?)
         FOR UPDATE`,
        [variantIds],
      );
      const stockByVariant = new Map(
        inventories.map((inventory) => [
          Number(inventory.id),
          Number(inventory.quantity),
        ]),
      );
      for (const item of items) {
        if (
          (stockByVariant.get(Number(item.variant_id)) || 0) + item.quantity >
          2147483647
        ) {
          const error = new Error(
            "Số lượng nhập vượt giới hạn tồn kho của phiên bản sản phẩm",
          );
          error.status = 409;
          throw error;
        }
      }

      for (const item of items) {
        if (item.specifications_json !== null) {
          const specifications = JSON.parse(item.specifications_json);
          await connection.query(
            `DELETE FROM product_variant_specs WHERE variant_id = ?`,
            [item.variant_id],
          );
          if (specifications.length) {
            const values = specifications.map((specification, index) => [
              item.variant_id,
              specification.group_name,
              specification.name,
              specification.value_text,
              specification.unit || null,
              specification.is_filterable ? 1 : 0,
              index,
            ]);
            await connection.query(
              `INSERT INTO product_variant_specs
                 (variant_id, group_name, name, value_text, unit, is_filterable, sort_order)
               VALUES ?`,
              [values],
            );
          }
        }
        await connection.query(
          `INSERT INTO inventories (variant_id, quantity)
           VALUES (?, ?)
           ON DUPLICATE KEY UPDATE
             quantity = COALESCE(quantity, 0) + VALUES(quantity)`,
          [item.variant_id, item.quantity],
        );
      }

      const [result] = await connection.query(
        `UPDATE stock_receipts
         SET status = 'completed'
         WHERE id = ? AND status = 'pending'`,
        [id],
      );
      if (result.affectedRows !== 1) {
        const error = new Error("Phiếu nhập đã được xử lý");
        error.status = 409;
        throw error;
      }
      await connection.commit();
      return { id, status: "completed" };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async cancel(id, user) {
    if (Number(user.role_id) !== 1) {
      const error = new Error("Chỉ quản trị viên được hủy phiếu nhập");
      error.status = 403;
      throw error;
    }
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [receipts] = await connection.query(
        `SELECT id, status
         FROM stock_receipts
         WHERE id = ?
         FOR UPDATE`,
        [id],
      );
      if (!receipts.length) {
        const error = new Error("Không tìm thấy phiếu nhập");
        error.status = 404;
        throw error;
      }
      if (receipts[0].status !== "pending") {
        const error = new Error("Chỉ có thể hủy phiếu nhập đang chờ");
        error.status = 409;
        throw error;
      }

      const [result] = await connection.query(
        `UPDATE stock_receipts
         SET status = 'cancelled'
         WHERE id = ? AND status = 'pending'`,
        [id],
      );
      if (result.affectedRows !== 1) {
        const error = new Error("Phiếu nhập đã được xử lý");
        error.status = 409;
        throw error;
      }
      await connection.commit();
      return { id, status: "cancelled" };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = StockReceipt;
