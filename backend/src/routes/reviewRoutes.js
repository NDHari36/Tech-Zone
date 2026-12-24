const express = require("express");
const router = express.Router();
const ReviewController = require("../controllers/reviewController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const auditMiddleware = require("../middlewares/auditMiddleware");

router.use(authMiddleware);
router.use(roleMiddleware(1, 3));

router.get("/", ReviewController.listForManagement);
router.patch(
  "/:id/visibility",
  auditMiddleware({ action: "review.visibility_update", entityType: "review" }),
  ReviewController.setVisibility,
);

module.exports = router;
