const coursesService = require("./courses.service");
const ApiResponse = require("../../utils/apiResponse");
const { getPaginationParams } = require("../../utils/pagination");

// Public
async function getPublicCourses(req, res) {
  const { page, limit } = getPaginationParams(req, 12, 100);
  const { search, category, level, price, sort } = req.query;

  const result = await coursesService.getPublicCourses({
    search,
    category,
    level,
    price,
    sort,
    page,
    limit,
  });

  return ApiResponse.success(
    res,
    200,
    "Published courses retrieved successfully.",
    result.items,
    result.pagination
  );
}

async function getCourseBySlugOrId(req, res) {
  const { slugOrId } = req.params;
  const course = await coursesService.getCourseBySlugOrId(slugOrId, req.user);
  return ApiResponse.success(res, 200, "Course details retrieved successfully.", course);
}

// Instructor
async function getInstructorCourses(req, res) {
  const { page, limit } = getPaginationParams(req, 20, 100);
  const { status, search } = req.query;

  const result = await coursesService.getInstructorCourses(req.user, {
    status,
    search,
    page,
    limit,
  });

  return ApiResponse.success(
    res,
    200,
    "Instructor courses retrieved successfully.",
    result.items,
    result.pagination
  );
}

async function createCourse(req, res) {
  const course = await coursesService.createCourse(req.user, req.body);
  return ApiResponse.success(res, 201, "Course draft created successfully.", course);
}

async function getInstructorCourseById(req, res) {
  const { id } = req.params;
  const course = await coursesService.getInstructorCourseById(req.user, id);
  return ApiResponse.success(res, 200, "Course retrieved successfully.", course);
}

async function updateCourse(req, res) {
  const { id } = req.params;
  const course = await coursesService.updateCourse(req.user, id, req.body);
  return ApiResponse.success(res, 200, "Course updated successfully.", course);
}

async function submitCourseForApproval(req, res) {
  const { id } = req.params;
  const course = await coursesService.submitCourseForApproval(req.user, id);
  return ApiResponse.success(
    res,
    200,
    "Course submitted for admin approval.",
    course
  );
}

async function deleteInstructorCourse(req, res) {
  const { id } = req.params;
  const result = await coursesService.deleteInstructorCourse(req.user, id);
  return ApiResponse.success(res, 200, result.message);
}

// Admin
async function getAllCoursesAdmin(req, res) {
  const { page, limit } = getPaginationParams(req, 20, 100);
  const { status, instructor, category, search } = req.query;

  const result = await coursesService.getAllCoursesAdmin({
    status,
    instructor,
    category,
    search,
    page,
    limit,
  });

  return ApiResponse.success(
    res,
    200,
    "Admin courses retrieved successfully.",
    result.items,
    result.pagination
  );
}

async function approveCourse(req, res) {
  const { id } = req.params;
  const { startDate, expiresAt } = req.body || {};
  const context = {
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.headers["user-agent"] || "",
  };
  const course = await coursesService.approveCourse(
    req.user,
    id,
    { startDate, expiresAt },
    context
  );
  return ApiResponse.success(res, 200, "Course approved and published.", course);
}

async function updateCourseDates(req, res) {
  const { id } = req.params;
  const { startDate, expiresAt } = req.body || {};
  const context = {
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.headers["user-agent"] || "",
  };
  const course = await coursesService.updateCourseDates(
    req.user,
    id,
    { startDate, expiresAt },
    context
  );
  return ApiResponse.success(res, 200, "Course schedule updated successfully.", course);
}

async function rejectCourse(req, res) {
  const { id } = req.params;
  const { rejectionReason, feedback } = req.body;
  const context = {
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.headers["user-agent"] || "",
  };
  const course = await coursesService.rejectCourse(req.user, id, {
    rejectionReason,
    feedback,
  }, context);
  return ApiResponse.success(res, 200, "Course rejected.", course);
}

async function publishCourse(req, res) {
  const { id } = req.params;
  const context = {
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.headers["user-agent"] || "",
  };
  const course = await coursesService.publishCourse(req.user, id, context);
  return ApiResponse.success(res, 200, "Course published successfully.", course);
}

async function unpublishCourse(req, res) {
  const { id } = req.params;
  const context = {
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.headers["user-agent"] || "",
  };
  const course = await coursesService.unpublishCourse(req.user, id, context);
  return ApiResponse.success(res, 200, "Course unpublished and moved to draft.", course);
}

async function deleteCourseAdmin(req, res) {
  const { id } = req.params;
  const context = {
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.headers["user-agent"] || "",
  };
  const result = await coursesService.deleteCourseAdmin(req.user, id, context);
  return ApiResponse.success(res, 200, result.message);
}

module.exports = {
  getPublicCourses,
  getCourseBySlugOrId,
  getInstructorCourses,
  createCourse,
  getInstructorCourseById,
  updateCourse,
  submitCourseForApproval,
  deleteInstructorCourse,
  getAllCoursesAdmin,
  approveCourse,
  updateCourseDates,
  rejectCourse,
  publishCourse,
  unpublishCourse,
  deleteCourseAdmin,
};

