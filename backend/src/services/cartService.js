const Cart = require("../models/cartModel");

class CartService {
  static async getOrCreateCart(userId) {
    const cart = await Cart.getCartByUserId(userId);

    if (cart) {
      return cart.id;
    }

    return await Cart.createCart(userId);
  }

  static async getCart(userId) {
    const cartId = await this.getOrCreateCart(userId);

    const items = await Cart.getCartItems(cartId);

    const total = items.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0,
    );

    return {
      cart_id: cartId,
      total,
      items,
    };
  }

  static async addItem(userId, productId, variantId, quantity) {
    const amount = Number(quantity);
    if (!Number.isInteger(amount) || amount < 1) {
      throw new Error("Số lượng phải là số nguyên lớn hơn 0");
    }

    const cartId = await this.getOrCreateCart(userId);

    let actualVariantId = variantId;

    if (!actualVariantId && productId) {
      const variant = await Cart.getCheapestVariant(productId);

      if (!variant) {
        throw new Error("Sản phẩm hiện không có phiên bản còn hàng");
      }

      actualVariantId = variant.id;
    }

    const variant = await Cart.getVariantById(actualVariantId);

    if (!variant || !variant.is_active) {
      throw new Error("Không tìm thấy thông tin cấu hình sản phẩm");
    }

    const stock = Number(variant.stock || 0);
    if (stock < 1) {
      throw new Error("Sản phẩm hiện đã hết hàng");
    }

    const existing = await Cart.getCartItem(cartId, actualVariantId);
    const existingQuantity = Number(existing?.qty || 0);
    const wasClamped = existingQuantity + amount > stock;

    await Cart.addOrIncrementCartItem(
      cartId,
      actualVariantId,
      amount,
      variant.price,
      stock,
    );

    const cart = await this.getCart(userId);
    const updatedItem = (cart.items || []).find(
      (item) => Number(item.variantId) === Number(actualVariantId),
    );
    return {
      ...cart,
      requestedQuantity: amount,
      remainingQuantity: Math.max(stock - existingQuantity, 0),
      stockLimit: stock,
      wasClamped,
      actualQuantity: Number(updatedItem?.quantity || 0),
    };
  }

  static async updateItemQty(userId, variantId, quantity) {
    const amount = Number(quantity);
    if (!Number.isInteger(amount) || amount < 1) {
      throw new Error("Số lượng phải là số nguyên lớn hơn 0");
    }

    const cartId = await this.getOrCreateCart(userId);
    const [variant, cartItem] = await Promise.all([
      Cart.getVariantById(variantId),
      Cart.getCartItem(cartId, variantId),
    ]);
    if (!variant || !cartItem) {
      throw new Error("Không tìm thấy sản phẩm trong giỏ hàng");
    }
    if (!variant.is_active) {
      throw new Error("Sản phẩm hiện không còn được bán");
    }
    const stock = Number(variant.stock || 0);
    if (stock < 1) {
      throw new Error("Sản phẩm hiện đã hết hàng, vui lòng xóa khỏi giỏ hàng");
    }

    await Cart.updateQuantity(cartId, variantId, Math.min(amount, stock));

    return await this.getCart(userId);
  }

  static async removeItem(userId, variantId) {
    const cartId = await this.getOrCreateCart(userId);

    await Cart.removeItem(cartId, variantId);

    return await this.getCart(userId);
  }
}

module.exports = CartService;
