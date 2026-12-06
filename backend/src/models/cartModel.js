const db = require("../config/db");

class Cart {
  static async getCartByUserId(userId) {
    const [carts] = await db.query("SELECT id FROM carts WHERE user_id = ?", [
      userId,
    ]);

    return carts[0] || null;
  }

  static async createCart(userId) {
    const [result] = await db.query(
      `INSERT INTO carts (user_id) VALUES (?)
       ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      [userId],
    );

    return result.insertId;
  }

  static async getCartItems(cartId) {
    const sql = `
      SELECT
        ci.id,
        ci.variant_id as variantId,
        ci.qty as quantity,
        ci.unit_price_snapshot as price,
        pv.color,
        pv.ram,
        pv.storage,
        p.id as productId,
        p.name as productName,
        i.quantity as stock,
        (
          SELECT image_url
          FROM product_images
          WHERE product_id = p.id
          AND is_primary = 1
          LIMIT 1
        ) AS productImage
      FROM cart_items ci
      JOIN product_variants pv ON ci.variant_id = pv.id
      JOIN products p ON pv.product_id = p.id
      LEFT JOIN inventories i ON pv.id = i.variant_id
      WHERE ci.cart_id = ?
    `;

    const [items] = await db.query(sql, [cartId]);

    return items;
  }

  static async getVariantById(variantId) {
    const [rows] = await db.query(
      `SELECT pv.*, i.quantity AS stock, p.is_active
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       LEFT JOIN inventories i ON i.variant_id = pv.id
       WHERE pv.id = ?`,
      [variantId],
    );

    return rows[0] || null;
  }

  static async getCheapestVariant(productId) {
    const [rows] = await db.query(
      `
      SELECT pv.id
      FROM product_variants pv
      JOIN inventories i ON i.variant_id = pv.id
      WHERE pv.product_id = ?
        AND i.quantity > 0
      ORDER BY pv.price ASC, pv.id ASC
      LIMIT 1
      `,
      [productId],
    );

    return rows[0] || null;
  }

  static async getCartItem(cartId, variantId) {
    const [rows] = await db.query(
      `
      SELECT *
      FROM cart_items
      WHERE cart_id = ?
      AND variant_id = ?
      `,
      [cartId, variantId],
    );

    return rows[0] || null;
  }

  static async addOrIncrementCartItem(
    cartId,
    variantId,
    quantity,
    price,
    stockLimit,
  ) {
    await db.query(
      `
      INSERT INTO cart_items
      (
        cart_id,
        variant_id,
        qty,
        unit_price_snapshot
      )
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        qty = LEAST(qty + ?, ?),
        unit_price_snapshot = ?
      `,
      [
        cartId,
        variantId,
        Math.min(quantity, stockLimit),
        price,
        quantity,
        stockLimit,
        price,
      ],
    );
  }

  static async updateQuantity(cartId, variantId, quantity) {
    const [result] = await db.query(
      `
      UPDATE cart_items ci
      JOIN inventories i ON i.variant_id = ci.variant_id
      SET ci.qty = LEAST(?, i.quantity)
      WHERE ci.cart_id = ?
        AND ci.variant_id = ?
        AND i.quantity > 0
      `,
      [quantity, cartId, variantId],
    );
    return result.affectedRows;
  }

  static async removeItem(cartId, variantId) {
    await db.query(
      `
      DELETE FROM cart_items
      WHERE cart_id = ?
      AND variant_id = ?
      `,
      [cartId, variantId],
    );
  }
}

module.exports = Cart;
