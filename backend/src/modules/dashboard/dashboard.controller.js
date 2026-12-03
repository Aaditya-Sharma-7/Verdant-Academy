const dashboardService = require("./dashboard.service");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Admin Dashboard Stats
 * GET /api/v1/dashboard/admin
 */
const getAdminDashboard = asyncHandler(async (req, res) => {
  const result = await dashboardService.getAdminDashboardStats();
  return ApiResponse.success(res, 200, "Admin dashboard stats retrieved successfully", result);
});

/**
 * Instructor Dashboard Stats
 * GET /api/v1/dashboard/instructor
 */
const getInstructorDashboard = asyncHandler(async (req, res) => {
  const range = req.query.range || "6m";
  const result = await dashboardService.getInstructorDashboardStats(req.user._id, range);
  return ApiResponse.success(res, 200, "Instructor dashboard stats retrieved successfully", result);
});

/**
 * Instructor Analytics Metrics & Graphs
 * GET /api/v1/dashboard/instructor/analytics
 */
const getInstructorAnalytics = asyncHandler(async (req, res) => {
  const range = req.query.range || "30d";
  const result = await dashboardService.getInstructorAnalytics(req.user._id, range);
  return ApiResponse.success(res, 200, "Instructor analytics retrieved successfully", result);
});

/**
 * Student Dashboard Stats
 * GET /api/v1/dashboard/student
 */
const getStudentDashboard = asyncHandler(async (req, res) => {
  const result = await dashboardService.getStudentDashboardStats(req.user._id);
  return ApiResponse.success(res, 200, "Student dashboard stats retrieved successfully", result);
});

module.exports = {
  getAdminDashboard,
  getInstructorDashboard,
  getInstructorAnalytics,
  getStudentDashboard,
};

