const categoriesService = require("./categories.service");
const ApiResponse = require("../../utils/apiResponse");
const { getPaginationParams } = require("../../utils/pagination");

async function getActiveCategories(req, res) {
  const { page, limit } = getPaginationParams(req, 50, 100);
  const search = req.query.search || "";

  const result = await categoriesService.getActiveCategories({ search, page, limit });
  return ApiResponse.success(res, 200, "Categories retrieved successfully.", result.items, result.pagination);
}

async function getCategoryBySlug(req, res) {
  const { slug } = req.params;
  const isAdmin = req.user && req.user.role === "admin";

  const category = await categoriesService.getCategoryBySlug(slug, isAdmin);
  return ApiResponse.success(res, 200, "Category retrieved successfully.", category);
}

async function getAllCategoriesAdmin(req, res) {
  const { page, limit } = getPaginationParams(req, 20, 100);
  const search = req.query.search || "";
  const status = req.query.status || "";

  const result = await categoriesService.getAllCategoriesAdmin({ search, status, page, limit });
  return ApiResponse.success(res, 200, "Admin categories retrieved successfully.", result.items, result.pagination);
}

async function createCategory(req, res) {
  const category = await categoriesService.createCategory(req.user, req.body);
  return ApiResponse.success(res, 201, "Category created successfully.", category);
}

async function updateCategory(req, res) {
  const { id } = req.params;
  const category = await categoriesService.updateCategory(id, req.body);
  return ApiResponse.success(res, 200, "Category updated successfully.", category);
}

async function deleteCategory(req, res) {
  const { id } = req.params;
  const result = await categoriesService.deleteCategory(id);
  return ApiResponse.success(res, 200, result.message);
}

module.exports = {
  getActiveCategories,
  getCategoryBySlug,
  getAllCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
};

