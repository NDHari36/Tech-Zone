const startedAt = Date.now();
const statusCounts = new Map();
let requestCount = 0;
let errorCount = 0;
let totalDurationMs = 0;

const recordRequest = (statusCode, durationMs) => {
  requestCount += 1;
  totalDurationMs += durationMs;
  statusCounts.set(statusCode, (statusCounts.get(statusCode) || 0) + 1);
  if (statusCode >= 500) errorCount += 1;
};

const getSnapshot = () => ({
  startedAt: new Date(startedAt).toISOString(),
  uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
  requests: {
    total: requestCount,
    serverErrors: errorCount,
    averageDurationMs: requestCount
      ? Math.round((totalDurationMs / requestCount) * 100) / 100
      : 0,
    byStatus: Object.fromEntries(statusCounts),
  },
  memory: {
    rssBytes: process.memoryUsage().rss,
    heapUsedBytes: process.memoryUsage().heapUsed,
    heapTotalBytes: process.memoryUsage().heapTotal,
  },
  nodeVersion: process.version,
  environment: process.env.NODE_ENV || "development",
});

module.exports = { recordRequest, getSnapshot };
