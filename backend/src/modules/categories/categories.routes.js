const express = require("express");
const categoriesController = require("./categories.controller");
const {
  validateCreateCategory,
  validateUpdateCategory,
} = require("./categories.validation");
const validate = require("../../middleware/validate.middleware");
const authenticate = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");
const asyncHandler = require("../../utils/asyncHandler");

const router = express.Router();

/**
 * Public Routes
 */

// List active categories
router.get("/", asyncHandler(categoriesController.getActiveCategories));

// Admin-only category management (placed before :slug parameter to prevent collision)
router.get(
  "/admin/all",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  asyncHandler(categoriesController.getAllCategoriesAdmin)
);

// Create category (Admin only)
router.post(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validate(validateCreateCategory),
  asyncHandler(categoriesController.createCategory)
);

// Update category (Admin only)
router.put(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validate(validateUpdateCategory),
  asyncHandler(categoriesController.updateCategory)
);

// Delete category (Admin only)
router.delete(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  asyncHandler(categoriesController.deleteCategory)
);

// Single category by slug or id (Public)
router.get("/:slug", asyncHandler(categoriesController.getCategoryBySlug));

module.exports = router;

