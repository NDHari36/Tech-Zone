const db = require("../config/db");

class Review {
  static async listForManagement({ search, rating, visibility, page, limit }) {
    const conditions = [];
    const params = [];

    if (search) {
      const searchPattern = `%${search}%`;
      conditions.push(
        "(p.name LIKE ? OR u.username LIKE ? OR COALESCE(u.full_name, '') LIKE ? OR COALESCE(r.comment, '') LIKE ?)",
      );
      params.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    if (rating !== null) {
      conditions.push("r.rating = ?");
      params.push(rating);
    }

    if (visibility !== null) {
      conditions.push("r.is_visible = ?");
      params.push(visibility);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";
    const [countRows] = await db.query(
      `
        SELECT COUNT(*) AS total
        FROM reviews r
        JOIN products p ON p.id = r.product_id
        JOIN users u ON u.id = r.user_id
        ${whereClause}
      `,
      params,
    );

    const [reviews] = await db.query(
      `
        SELECT
          r.id,
          r.product_id,
          r.order_id,
          r.rating,
          r.comment,
          r.is_visible,
          r.created_at,
          p.name AS product_name,
          u.username AS display_name,
          u.full_name,
          (
            SELECT MAX(oi.variant_snapshot)
            FROM order_items oi
            JOIN product_variants pv
              ON pv.id = oi.variant_id
            WHERE oi.order_id = r.order_id
              AND pv.product_id = r.product_id
          ) AS variant_bought
        FROM reviews r
        JOIN products p ON p.id = r.product_id
        JOIN users u ON u.id = r.user_id
        ${whereClause}
        ORDER BY r.created_at DESC, r.id DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, (page - 1) * limit],
    );

    return {
      reviews,
      total: Number(countRows[0]?.total || 0),
      page,
      limit,
    };
  }

  static async setVisibility(id, isVisible) {
    const [result] = await db.query(
      "UPDATE reviews SET is_visible = ? WHERE id = ?",
      [isVisible, id],
    );

    if (result.affectedRows === 0) {
      const [rows] = await db.query(
        "SELECT id FROM reviews WHERE id = ? LIMIT 1",
        [id],
      );
      return rows.length > 0;
    }

    return true;
  }
}

module.exports = Review;
