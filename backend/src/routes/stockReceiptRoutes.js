const express = require("express");
const router = express.Router();
const StockReceiptController = require("../controllers/stockReceiptController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const auditMiddleware = require("../middlewares/auditMiddleware");

router.use(authMiddleware);
router.get(
  "/products",
  roleMiddleware(1, 3),
  StockReceiptController.getAvailableProducts,
);
router.get("/", roleMiddleware(1, 3), StockReceiptController.list);
router.post(
  "/",
  roleMiddleware(1),
  auditMiddleware({ action: "stock_receipt.create", entityType: "stock_receipt" }),
  StockReceiptController.create,
);
router.get("/:id", roleMiddleware(1, 3), StockReceiptController.getById);
router.patch(
  "/:id",
  roleMiddleware(1, 3),
  auditMiddleware({ action: "stock_receipt.update", entityType: "stock_receipt" }),
  StockReceiptController.updatePending,
);
router.post(
  "/:id/complete",
  roleMiddleware(1, 3),
  auditMiddleware({ action: "stock_receipt.complete", entityType: "stock_receipt" }),
  StockReceiptController.complete,
);
router.post(
  "/:id/cancel",
  roleMiddleware(1),
  auditMiddleware({ action: "stock_receipt.cancel", entityType: "stock_receipt" }),
  StockReceiptController.cancel,
);

module.exports = router;
