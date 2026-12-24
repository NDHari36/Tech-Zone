const db = require("../config/db");
const AuditLog = require("../models/auditLogModel");
const runtimeMetrics = require("../services/runtimeMetrics");
const logger = require("../utils/logger");

const parsePositiveInteger = (value, fallback, maximum) => {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    const error = new Error("Tham số phân trang không hợp lệ.");
    error.status = 400;
    throw error;
  }
  return parsed;
};

class OperationsController {
  static async health(req, res) {
    try {
      await db.query("SELECT 1");
      return res.status(200).json({
        status: "ok",
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error({
        event: "health.database_unavailable",
        requestId: req.requestId,
        error: error.message,
      });
      return res.status(503).json({
        status: "unavailable",
        timestamp: new Date().toISOString(),
      });
    }
  }

  static async overview(req, res) {
    try {
      const startedAt = Date.now();
      await db.query("SELECT 1");
      return res.json({
        success: true,
        result: {
          ...runtimeMetrics.getSnapshot(),
          database: {
            status: "connected",
            responseTimeMs: Date.now() - startedAt,
          },
        },
      });
    } catch (error) {
      logger.error({
        event: "operations.overview_failed",
        requestId: req.requestId,
        error: error.message,
      });
      return res.status(503).json({
        success: false,
        message: "Không thể tải trạng thái vận hành.",
      });
    }
  }

  static async auditLogs(req, res) {
    try {
      const page = parsePositiveInteger(req.query.page, 1, 1000000);
      const limit = parsePositiveInteger(req.query.limit, 20, 100);
      const action = req.query.action || "";
      const entityType = req.query.entityType || "";
      const allowedEntities = new Set([
        "",
        "product",
        "user",
        "order",
        "stock_receipt",
        "review",
        "product_image",
        "staff_product_permission",
      ]);

      if (
        typeof action !== "string" ||
        action.length > 100 ||
        typeof entityType !== "string" ||
        !allowedEntities.has(entityType)
      ) {
        return res.status(400).json({
          success: false,
          message: "Bộ lọc lịch sử quản trị không hợp lệ.",
        });
      }

      const result = await AuditLog.list({
        page,
        limit,
        action,
        entityType,
      });
      return res.json({ success: true, result });
    } catch (error) {
      logger.error({
        event: "operations.audit_list_failed",
        requestId: req.requestId,
        error: error.message,
      });
      return res.status(error.status || 500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = OperationsController;
