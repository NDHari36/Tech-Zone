const StockReceiptService = require("../services/stockReceiptService");
const { emitInventoryUpdated } = require("../utils/realtimeEvents");

class StockReceiptController {
  static async getAvailableProducts(req, res) {
    try {
      const products = await StockReceiptService.getAvailableProducts();
      res.json({ success: true, result: products });
    } catch (error) {
      console.error("Lỗi tải danh sách sản phẩm nhập kho:", error);
      res
        .status(error.status || 500)
        .json({ success: false, message: error.message });
    }
  }

  static async list(req, res) {
    try {
      const receipts = await StockReceiptService.list(req.user);
      res.json({ success: true, result: receipts });
    } catch (error) {
      console.error("Lỗi tải danh sách phiếu nhập:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  static async getById(req, res) {
    try {
      const receipt = await StockReceiptService.getById(
        req.params.id,
        req.user,
      );
      res.json({ success: true, result: receipt });
    } catch (error) {
      console.error("Lỗi tải phiếu nhập:", error);
      res
        .status(error.status || 500)
        .json({ success: false, message: error.message });
    }
  }

  static async create(req, res) {
    try {
      const receipt = await StockReceiptService.create(req.user, req.body);
      res.status(201).json({ success: true, result: receipt });
    } catch (error) {
      console.error("Lỗi tạo phiếu nhập:", error);
      res
        .status(error.status || 500)
        .json({ success: false, message: error.message });
    }
  }

  static async updatePending(req, res) {
    try {
      const result = await StockReceiptService.updatePending(
        req.params.id,
        req.user,
        req.body,
      );
      res.json({ success: true, result });
    } catch (error) {
      console.error("Lỗi cập nhật phiếu nhập:", error);
      res
        .status(error.status || 500)
        .json({ success: false, message: error.message });
    }
  }

  static async complete(req, res) {
    try {
      const receipt = await StockReceiptService.complete(
        req.params.id,
        req.user,
      );
      emitInventoryUpdated(req.app.get("socketio"));
      res.json({ success: true, result: receipt });
    } catch (error) {
      console.error("Lỗi hoàn tất phiếu nhập:", error);
      res
        .status(error.status || 500)
        .json({ success: false, message: error.message });
    }
  }

  static async cancel(req, res) {
    try {
      const receipt = await StockReceiptService.cancel(
        req.params.id,
        req.user,
      );
      res.json({ success: true, result: receipt });
    } catch (error) {
      console.error("Lỗi hủy phiếu nhập:", error);
      res
        .status(error.status || 500)
        .json({ success: false, message: error.message });
    }
  }
}

module.exports = StockReceiptController;
