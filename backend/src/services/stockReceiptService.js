const StockReceipt = require("../models/stockReceiptModel");

const badRequest = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

const hasAtMostTwoDecimalPlaces = (value) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-7;

class StockReceiptService {
  static normalizeItems(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw badRequest("Phiếu nhập phải có ít nhất một sản phẩm");
    }

    const seenVariants = new Set();
    const seenSkus = new Set();
    return items.map((item) => {
      const quantity = Number(item?.quantity);
      if (
        item?.import_price === undefined ||
        item?.import_price === null ||
        item?.import_price === ""
      ) {
        throw badRequest("Giá nhập không hợp lệ");
      }
      const importPrice = Number(item?.import_price);

      if (
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > 2147483647
      ) {
        throw badRequest("Số lượng nhập phải là số nguyên dương");
      }
      if (
        !Number.isFinite(importPrice) ||
        importPrice < 0 ||
        importPrice > 9999999999.99 ||
        !hasAtMostTwoDecimalPlaces(importPrice)
      ) {
        throw badRequest("Giá nhập không hợp lệ");
      }

      const common = { quantity, import_price: importPrice };
      const kind = item.kind || "existing";
      if (kind === "existing") {
        const variantId = Number(item?.variant_id);
        if (!Number.isSafeInteger(variantId) || variantId <= 0) {
          throw badRequest("Phiên bản sản phẩm không hợp lệ");
        }
        if (seenVariants.has(variantId)) {
          throw badRequest(
            "Không được lặp phiên bản sản phẩm trong phiếu nhập",
          );
        }
        seenVariants.add(variantId);
        return { ...common, kind, variant_id: variantId };
      }

      if (kind !== "new_variant" && kind !== "new_product") {
        throw badRequest("Loại sản phẩm trong phiếu nhập không hợp lệ");
      }

      const productId = Number(item?.product_id);
      if (
        kind === "new_variant" &&
        (!Number.isSafeInteger(productId) || productId <= 0)
      ) {
        throw badRequest("Vui lòng chọn sản phẩm để thêm SKU");
      }

      let product = null;
      if (kind === "new_product") {
        const name = String(item?.product?.name || "").trim();
        const brandId = Number(item?.product?.brand_id);
        const categoryId = Number(item?.product?.category_id);
        const description = String(item?.product?.description || "").trim();
        if (!name || name.length > 200) {
          throw badRequest("Tên sản phẩm phải có tối đa 200 ký tự");
        }
        if (
          !Number.isSafeInteger(brandId) ||
          brandId <= 0 ||
          !Number.isSafeInteger(categoryId) ||
          categoryId <= 0
        ) {
          throw badRequest("Thương hiệu hoặc danh mục sản phẩm không hợp lệ");
        }
        if (description.length > 10000) {
          throw badRequest("Mô tả sản phẩm không được vượt quá 10000 ký tự");
        }
        product = {
          name,
          brand_id: brandId,
          category_id: categoryId,
          description,
        };
      }

      const variant = item?.variant || {};
      const sku = String(variant.sku || "").trim();
      if (
        variant.price === undefined ||
        variant.price === null ||
        String(variant.price).trim() === ""
      ) {
        throw badRequest("Giá bán SKU không hợp lệ");
      }
      const price = Number(variant.price);
      const ram = String(variant.ram || "").trim();
      const storage = String(variant.storage || "").trim();
      const color = String(variant.color || "").trim();
      if (!sku || sku.length > 100) {
        throw badRequest("SKU phải có tối đa 100 ký tự và không được để trống");
      }
      if (
        !Number.isFinite(price) ||
        price < 0 ||
        price > 9999999999.99 ||
        !hasAtMostTwoDecimalPlaces(price)
      ) {
        throw badRequest("Giá bán SKU không hợp lệ");
      }
      if (ram.length > 50 || storage.length > 50 || color.length > 50) {
        throw badRequest("Thông tin RAM, bộ nhớ hoặc màu không hợp lệ");
      }
      const normalizedSku = sku.toLowerCase();
      if (seenSkus.has(normalizedSku)) {
        throw badRequest("SKU bị lặp trong phiếu nhập");
      }
      seenSkus.add(normalizedSku);

      return {
        ...common,
        kind,
        ...(kind === "new_variant" ? { product_id: productId } : { product }),
        variant: {
          sku,
          price,
          ram,
          storage,
          color,
          specifications: this.normalizeSpecifications(
            variant.specifications || [],
          ),
        },
      };
    });
  }

  static normalizeSpecifications(specifications) {
    if (!Array.isArray(specifications)) {
      throw badRequest("Danh sách thông số sản phẩm không hợp lệ");
    }

    return specifications.map((specification) => {
      const groupName = String(specification?.group_name || "").trim();
      const name = String(specification?.name || "").trim();
      const value = String(specification?.value_text ?? "").trim();
      const unit = String(specification?.unit || "").trim();
      if (
        !groupName ||
        groupName.length > 120 ||
        !name ||
        name.length > 120 ||
        value.length > 255 ||
        unit.length > 50
      ) {
        throw badRequest("Tên nhóm, thông số hoặc giá trị không hợp lệ");
      }

      return {
        group_name: groupName,
        name,
        value_text: value,
        unit,
        is_filterable:
          specification.is_filterable === true ||
          Number(specification.is_filterable) === 1,
      };
    });
  }

  static normalizeReceiptUpdates(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw badRequest("Phiếu nhập phải có ít nhất một sản phẩm");
    }

    const seenIds = new Set();
    return items.map((item) => {
      const id = Number(item?.id);
      const quantity = Number(item?.quantity);
      if (!Number.isSafeInteger(id) || id <= 0 || seenIds.has(id)) {
        throw badRequest("Dòng sản phẩm trong phiếu không hợp lệ");
      }
      if (
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > 2147483647
      ) {
        throw badRequest("Số lượng nhập phải là số nguyên dương");
      }
      if (!Array.isArray(item.specifications)) {
        throw badRequest("Danh sách thông số sản phẩm không hợp lệ");
      }

      seenIds.add(id);
      return {
        id,
        quantity,
        specifications: this.normalizeSpecifications(item.specifications),
      };
    });
  }

  static async getAvailableProducts() {
    return StockReceipt.getAvailableProducts();
  }

  static async list(user) {
    return StockReceipt.list(user);
  }

  static async getById(id, user) {
    const receiptId = Number(id);
    if (!Number.isSafeInteger(receiptId) || receiptId <= 0) {
      const error = new Error("Mã phiếu nhập không hợp lệ");
      error.status = 400;
      throw error;
    }

    const receipt = await StockReceipt.getById(receiptId, user);
    if (!receipt) {
      const error = new Error("Không tìm thấy phiếu nhập");
      error.status = 404;
      throw error;
    }
    return receipt;
  }

  static async create(user, data) {
    const note = typeof data?.note === "string" ? data.note.trim() : "";
    if (note.length > 5000) {
      throw badRequest("Ghi chú không được vượt quá 5000 ký tự");
    }
    const assignedTo = Number(data?.assigned_to);
    if (!Number.isSafeInteger(assignedTo) || assignedTo <= 0) {
      throw badRequest("Vui lòng giao phiếu cho một nhân viên");
    }

    return StockReceipt.create(user, {
      note,
      assignedTo,
      items: this.normalizeItems(data?.items),
    });
  }

  static async updatePending(id, user, data) {
    const receiptId = Number(id);
    if (!Number.isSafeInteger(receiptId) || receiptId <= 0) {
      throw badRequest("Mã phiếu nhập không hợp lệ");
    }
    return StockReceipt.updatePending(
      receiptId,
      user,
      this.normalizeReceiptUpdates(data?.items),
    );
  }

  static async complete(id, user) {
    const receiptId = Number(id);
    if (!Number.isSafeInteger(receiptId) || receiptId <= 0) {
      const error = new Error("Mã phiếu nhập không hợp lệ");
      error.status = 400;
      throw error;
    }
    return StockReceipt.complete(receiptId, user);
  }

  static async cancel(id, user) {
    const receiptId = Number(id);
    if (!Number.isSafeInteger(receiptId) || receiptId <= 0) {
      const error = new Error("Mã phiếu nhập không hợp lệ");
      error.status = 400;
      throw error;
    }
    return StockReceipt.cancel(receiptId, user);
  }
}

module.exports = StockReceiptService;
