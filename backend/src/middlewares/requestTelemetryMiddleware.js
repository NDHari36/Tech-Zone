const { randomUUID } = require("node:crypto");
const logger = require("../utils/logger");
const runtimeMetrics = require("../services/runtimeMetrics");

const requestTelemetryMiddleware = (req, res, next) => {
  const requestId = randomUUID();
  const startedAt = process.hrtime.bigint();
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  res.once("finish", () => {
    const durationMs =
      Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    runtimeMetrics.recordRequest(res.statusCode, durationMs);

    logger.info({
      event: "http.request",
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
      userId: req.user?.id || null,
    });
  });

  next();
};

module.exports = requestTelemetryMiddleware;
