const AuditLog = require("../models/auditLogModel");
const logger = require("../utils/logger");

const auditMiddleware = ({ action, entityType }) => (req, res, next) => {
  const sendJson = res.json.bind(res);

  res.json = (body) => {
    if (res.statusCode < 200 || res.statusCode >= 300) {
      res.json = sendJson;
      return sendJson(body);
    }

    res.json = sendJson;
    const result = body?.result;
    const entry = {
      requestId: req.requestId || null,
      actorId: req.user?.id || null,
      actorName: req.user?.username || "unknown",
      actorRoleId: Number(req.user?.role_id) || null,
      action,
      entityType,
      entityId:
        req.params?.id ||
        req.params?.imageId ||
        result?.id ||
        result?.orderId ||
        result?.receipt?.id ||
        null,
      changedFields: Object.keys(
        req.body && typeof req.body === "object" ? req.body : {},
      ),
    };

    AuditLog.create(entry)
      .then(() => sendJson(body))
      .catch((error) => {
        logger.error({
          event: "audit.write_failed",
          requestId: entry.requestId,
          action: entry.action,
          entityType: entry.entityType,
          error: error.message,
        });
        sendJson(body);
      });

    return res;
  };

  next();
};

module.exports = auditMiddleware;
