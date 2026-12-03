const adminService = require("./admin.service");
const ApiResponse = require("../../utils/apiResponse");
const { getPaginationParams } = require("../../utils/pagination");

/**
 * List, search, filter, and paginate users
 * GET /api/v1/admin/users
 */
async function listUsers(req, res) {
  const { page, limit, skip } = getPaginationParams(req, 10, 100);
  const { search, role, status, sortBy, sortOrder } = req.query;

  const result = await adminService.listUsers({
    page,
    limit,
    skip,
    search,
    role,
    status,
    sortBy,
    sortOrder,
  });

  return ApiResponse.success(
    res,
    200,
    "Users retrieved successfully.",
    result.users,
    result.meta
  );
}

/**
 * View single user profile
 * GET /api/v1/admin/users/:id
 */
async function getUserById(req, res) {
  const result = await adminService.getUserById(req.params.id);

  return ApiResponse.success(
    res,
    200,
    "User details retrieved successfully.",
    result
  );
}

/**
 * Admin updates user/student details
 * PATCH /api/v1/admin/users/:id
 */
async function updateUser(req, res) {
  const ipAddress = req.ip || req.socket.remoteAddress || "";
  const userAgent = req.headers["user-agent"] || "";

  const result = await adminService.updateUserByAdmin({
    targetUserId: req.params.id,
    updates: req.body,
    actorId: req.user._id,
    ipAddress,
    userAgent,
  });

  return ApiResponse.success(
    res,
    200,
    "User profile updated successfully.",
    result
  );
}

/**
 * Provision new Instructor account
 * POST /api/v1/admin/instructors
 */
async function provisionInstructor(req, res) {
  const { name, email, password, headline, bio } = req.body;
  const ipAddress = req.ip || req.socket.remoteAddress || "";
  const userAgent = req.headers["user-agent"] || "";

  const instructor = await adminService.provisionInstructor({
    name,
    email,
    password,
    headline,
    bio,
    actorId: req.user._id,
    ipAddress,
    userAgent,
  });

  return ApiResponse.success(
    res,
    201,
    "Instructor account provisioned successfully. First login password change is required.",
    { instructor }
  );
}

/**
 * Update user account status (active, suspended, deactivated)
 * PATCH /api/v1/admin/users/:id/status
 */
async function updateUserStatus(req, res) {
  const { status, reason } = req.body;
  const ipAddress = req.ip || req.socket.remoteAddress || "";
  const userAgent = req.headers["user-agent"] || "";

  const result = await adminService.updateUserStatus({
    targetUserId: req.params.id,
    status,
    reason,
    actorId: req.user._id,
    ipAddress,
    userAgent,
  });

  return ApiResponse.success(
    res,
    200,
    `User account status updated to '${status}'.`,
    result
  );
}

/**
 * Revoke all active sessions for a target user
 * POST /api/v1/admin/users/:id/revoke-sessions
 */
async function revokeUserSessions(req, res) {
  const ipAddress = req.ip || req.socket.remoteAddress || "";
  const userAgent = req.headers["user-agent"] || "";

  const result = await adminService.revokeUserSessions({
    targetUserId: req.params.id,
    actorId: req.user._id,
    ipAddress,
    userAgent,
  });

  return ApiResponse.success(
    res,
    200,
    `Revoked ${result.revokedCount} active session(s).`,
    result
  );
}

/**
 * Retrieve paginated activity logs
 * GET /api/v1/admin/activity-logs
 */
async function getActivityLogs(req, res) {
  const { page, limit, skip } = getPaginationParams(req, 20, 100);
  const { action, actorId, targetId } = req.query;

  const result = await adminService.getActivityLogs({
    page,
    limit,
    skip,
    action,
    actorId,
    targetId,
  });

  return ApiResponse.success(
    res,
    200,
    "Activity logs retrieved successfully.",
    result.logs,
    result.meta
  );
}

module.exports = {
  listUsers,
  getUserById,
  updateUser,
  provisionInstructor,
  updateUserStatus,
  revokeUserSessions,
  getActivityLogs,
};

