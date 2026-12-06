const express = require("express");
const router = express.Router();
const OperationsController = require("../controllers/operationsController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");

router.get("/health", OperationsController.health);
router.get(
  "/overview",
  authMiddleware,
  roleMiddleware(1),
  OperationsController.overview,
);
router.get(
  "/audit-logs",
  authMiddleware,
  roleMiddleware(1),
  OperationsController.auditLogs,
);

module.exports = router;
