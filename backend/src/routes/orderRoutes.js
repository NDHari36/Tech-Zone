const express = require("express");
const router = express.Router();
const OrderController = require("../controllers/orderController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const auditMiddleware = require("../middlewares/auditMiddleware");

// Quản lý đơn hàng dành cho admin và nhân viên.
router.get(
  "/all",
  authMiddleware,
  roleMiddleware(1, 3),
  OrderController.getAllOrders,
);
router.get(
  "/admin/:id",
  authMiddleware,
  roleMiddleware(1, 3),
  OrderController.getOrderDetailForAdmin,
);
router.patch(
  "/admin/:id/status",
  authMiddleware,
  roleMiddleware(1, 3),
  auditMiddleware({ action: "order.status_update", entityType: "order" }),
  OrderController.updateOrderStatus,
);

// CÁC ROUTE DÀNH CHO KHÁCH HÀNG (USER)
router.post("/", authMiddleware, OrderController.createOrder);
router.get("/", authMiddleware, OrderController.getMyOrders);
router.get("/:id", authMiddleware, OrderController.getOrderDetail);
router.patch("/:id/cancel", authMiddleware, OrderController.cancelOrder);

module.exports = router;
