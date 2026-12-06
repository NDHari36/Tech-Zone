const ReviewService = require("../services/reviewService");

class ReviewController {
  static async listForManagement(req, res) {
    try {
      const result = await ReviewService.getManagementReviews(req.query);
      res.json({ success: true, result });
    } catch (error) {
      console.error("Lỗi tải danh sách đánh giá:", error);
      res.status(error.status || 500).json({
        success: false,
        message: error.message,
      });
    }
  }

  static async setVisibility(req, res) {
    try {
      const result = await ReviewService.setVisibility(
        req.params.id,
        req.body?.is_visible,
      );
      res.json({
        success: true,
        result,
        message: result.is_visible
          ? "Đã hiện đánh giá."
          : "Đã ẩn đánh giá.",
      });
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái đánh giá:", error);
      res.status(error.status || 500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = ReviewController;
