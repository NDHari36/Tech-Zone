const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const addressController = require("../controllers/addressController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const auditMiddleware = require("../middlewares/auditMiddleware");

// --- DÀNH CHO KHÁCH HÀNG (USER) ---
router.put("/profile", authMiddleware, userController.updateProfile);
router.get("/me", authMiddleware, userController.getMe);
router.patch("/change-pwd", authMiddleware, userController.changePassword);

router.get("/address", authMiddleware, addressController.getMyAddresses);
router.post("/address", authMiddleware, addressController.createAddress);
router.delete("/address/:id", authMiddleware, addressController.deleteAddress);

router.patch(
  "/address/:id/default",
  authMiddleware,
  addressController.setDefaultAddress,
);
// --- DÀNH CHO QUẢN TRỊ VIÊN (ADMIN) ---
router.get(
  "/all",
  authMiddleware,
  roleMiddleware(1),
  userController.getAllUsers,
);
router.post(
  "/",
  authMiddleware,
  roleMiddleware(1),
  auditMiddleware({ action: "user.create", entityType: "user" }),
  userController.createUser,
);
router.get(
  "/address/:userId",
  authMiddleware,
  roleMiddleware(1),
  addressController.getAddressesByUserId,
);
router.get(
  "/me/product-permissions",
  authMiddleware,
  roleMiddleware(3),
  userController.getMyStaffProductPermissions,
);
router.get(
  "/:id/product-permissions",
  authMiddleware,
  roleMiddleware(1),
  userController.getStaffProductPermissions,
);
router.put(
  "/:id/product-permissions",
  authMiddleware,
  roleMiddleware(1),
  auditMiddleware({
    action: "staff_product_permission.update",
    entityType: "staff_product_permission",
  }),
  userController.setStaffProductPermissions,
);

router.put(
  "/:id",
  authMiddleware,
  roleMiddleware(1),
  auditMiddleware({ action: "user.update", entityType: "user" }),
  userController.updateUser,
);
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware(1),
  auditMiddleware({ action: "user.delete", entityType: "user" }),
  userController.deleteUser,
);
module.exports = router;
