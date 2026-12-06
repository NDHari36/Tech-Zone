const db = require("../config/db");

class Category {
  static async getAll() {
    const [rows] = await db.query(
      `SELECT id, name, parent_id
       FROM categories
       ORDER BY name ASC`,
    );
    return rows;
  }
}

module.exports = Category;
