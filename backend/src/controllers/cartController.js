const CartService = require("../services/cartService");
const { emitCartUpdated } = require("../utils/realtimeEvents");

class CartController {
  static async getMyCart(req, res) {
    try {
      const userId = req.user.id;
      const cart = await CartService.getCart(userId);
      res.json({ result: cart });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  static async addToCart(req, res) {
    try {
      const userId = req.user.id;
      const { productId, quantity = 1 } = req.body;
      const variantId = req.body.variantId || req.params.variantId;

      if (!productId && !variantId) {
        return res.status(400).json({ message: "Thiếu thông tin sản phẩm" });
      }

      const updatedCart = await CartService.addItem(
        userId,
        productId,
        variantId,
        quantity,
      );
      emitCartUpdated(req.app.get("socketio"), userId);
      res
        .status(200)
        .json({ message: "Đã thêm vào giỏ hàng", result: updatedCart });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  static async updateQuantity(req, res) {
    try {
      const userId = req.user.id;
      const { variantId, quantity } = req.body;

      const updatedCart = await CartService.updateItemQty(
        userId,
        variantId,
        quantity,
      );
      emitCartUpdated(req.app.get("socketio"), userId);
      res.json({ message: "Đã cập nhật số lượng", result: updatedCart });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }

  static async removeItem(req, res) {
    try {
      const userId = req.user.id;
      const { variantId } = req.params;

      const updatedCart = await CartService.removeItem(userId, variantId);
      emitCartUpdated(req.app.get("socketio"), userId);
      res.json({ message: "Đã xóa sản phẩm khỏi giỏ", result: updatedCart });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
}

module.exports = CartController;
