const Category = require("../models/categoryModel");

class CategoryController {
  static async getCategories(req, res) {
    try {
      const categories = await Category.getAll();
      res.json({ success: true, result: categories });
    } catch (error) {
      console.error("Lỗi tải danh sách danh mục:", error);
      res.status(500).json({
        success: false,
        message: "Không thể tải danh sách danh mục",
      });
    }
  }
}

module.exports = CategoryController;
