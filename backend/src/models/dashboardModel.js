const db = require("../config/db");

class Dashboard {
  static getDateFilter(startDate, endDate, tableAlias = "") {
    let whereClause = "WHERE 1=1";
    let params = [];
    const prefix = tableAlias ? `${tableAlias}.` : "";

    if (startDate && endDate) {
      whereClause = `WHERE DATE(${prefix}created_at) BETWEEN ? AND ?`;
      params = [startDate, endDate];
    } else {
      whereClause = `WHERE ${prefix}created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')`;
    }
    return { whereClause, params };
  }

  static async getOverviewStats(startDate, endDate) {
    const { whereClause, params } = this.getDateFilter(startDate, endDate);
    const sql = `
      SELECT 
        (SELECT COALESCE(SUM(total), 0) FROM orders ${whereClause} AND status = 'completed') AS totalRevenue,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE DATE(created_at) = CURDATE() AND status = 'completed') AS todayRevenue,
        (SELECT COUNT(id) FROM orders ${whereClause}) AS totalOrders,
        (SELECT COUNT(id) FROM users ${whereClause}) AS totalCustomers,
        (SELECT COUNT(*) FROM (
          SELECT pv.product_id
          FROM product_variants pv
          LEFT JOIN inventories i ON i.variant_id = pv.id
          GROUP BY pv.product_id
          HAVING COALESCE(SUM(i.quantity), 0) < 10
        ) AS low_stock_products) AS lowStock
    `;
    const [rows] = await db.query(sql, [...params, ...params, ...params]);
    return rows[0];
  }

  static async getRevenueChart(startDate, endDate) {
    const { whereClause, params } = this.getDateFilter(startDate, endDate);

    const sql = `
    SELECT
      order_date,
      DATE_FORMAT(order_date, '%d/%m') AS name,
      total
    FROM (
      SELECT
        DATE(created_at) AS order_date,
        SUM(total) AS total
      FROM orders
      ${whereClause} AND status = 'completed'
      GROUP BY DATE(created_at)
    ) AS grouped_revenue
    ORDER BY order_date ASC
  `;

    const [rows] = await db.query(sql, params);
    return rows;
  }
  static async getOrdersChart(startDate, endDate) {
    const { whereClause, params } = this.getDateFilter(startDate, endDate);

    const sql = `
    SELECT
      order_date,
      DATE_FORMAT(order_date, '%d/%m') AS name,
      completed,
      pending,
      cancelled
    FROM (
      SELECT 
        DATE(created_at) AS order_date,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
      FROM orders
      ${whereClause}
      GROUP BY DATE(created_at)
    ) AS grouped_orders
    ORDER BY order_date ASC
  `;

    const [rows] = await db.query(sql, params);
    return rows;
  }

  static async getRecentOrders(startDate, endDate) {
    const { whereClause, params } = this.getDateFilter(startDate, endDate, "o");

    const sql = `
    SELECT 
      o.id,
      o.code,
      o.total,
      o.status,
      o.created_at,
      u.full_name,
      u.username,
      u.phone,
      u.email
    FROM orders o
    LEFT JOIN users u ON o.user_id = u.id
    ${whereClause}
    ORDER BY o.created_at DESC
    LIMIT 10
  `;

    const [rows] = await db.query(sql, params);

    return rows;
  }
}

module.exports = Dashboard;
