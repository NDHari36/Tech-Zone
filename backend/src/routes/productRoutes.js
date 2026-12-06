const express = require("express");
const router = express.Router();
const ProductController = require("../controllers/productController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const auditMiddleware = require("../middlewares/auditMiddleware");
const upload = require("../middlewares/uploadMiddleware");

router.get("/", ProductController.getAllProducts);
router.get("/suggestions", ProductController.getSuggestions);
router.get("/hero-sale", ProductController.getHeroSale);
router.get("/:id", ProductController.getProductById);

router.get("/:id/reviews", ProductController.getReviews);

router.get("/:id/can-review", authMiddleware, ProductController.checkCanReview);

router.post("/:id/reviews", authMiddleware, ProductController.addReview);

router.post(
  "/:id/images",
  authMiddleware,
  roleMiddleware(1),
  auditMiddleware({ action: "product.image_upload", entityType: "product" }),
  upload.single("image"),
  ProductController.uploadImage,
);
router.delete(
  "/images/:imageId",
  authMiddleware,
  roleMiddleware(1),
  auditMiddleware({
    action: "product.image_delete",
    entityType: "product_image",
  }),
  ProductController.removeImage,
);
router.put(
  "/:id/images/:imageId/primary",
  authMiddleware,
  roleMiddleware(1),
  auditMiddleware({
    action: "product.image_set_primary",
    entityType: "product",
  }),
  ProductController.setPrimaryImage,
);

router.post(
  "/",
  authMiddleware,
  roleMiddleware(1),
  auditMiddleware({ action: "product.create", entityType: "product" }),
  ProductController.createProduct,
);
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware(1, 3),
  auditMiddleware({ action: "product.update", entityType: "product" }),
  ProductController.updateProduct,
);
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware(1),
  auditMiddleware({ action: "product.archive", entityType: "product" }),
  ProductController.deleteProduct,
);

module.exports = router;
