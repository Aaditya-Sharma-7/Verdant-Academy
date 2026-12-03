const express = require("express");
const cartController = require("./cart.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

// All cart routes require authentication (Student or Admin)
router.use(authenticate, authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN));

router.get("/", cartController.getCart);
router.post("/items", cartController.addItemToCart);
router.delete("/items/:courseId", cartController.removeItemFromCart);
router.post("/coupon", cartController.applyCouponToCart);
router.delete("/coupon", cartController.removeCouponFromCart);
router.delete("/", cartController.clearCart);

module.exports = router;

