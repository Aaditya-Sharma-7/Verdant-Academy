const analyticsService = require("./analytics.service");
const ApiResponse = require("../../utils/apiResponse");

async function getInstructorAnalytics(req, res) {
  const result = await analyticsService.getInstructorCourseAnalytics(req.user, {
    range: req.query.range,
    courseId: req.query.courseId,
  });
  return ApiResponse.success(res, 200, "Instructor course analytics retrieved.", result);
}

async function listCourseStudents(req, res) {
  const result = await analyticsService.listInstructorCourseStudents(
    req.params.courseId,
    req.user,
    {
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
    }
  );
  return ApiResponse.success(res, 200, "Course student performance list retrieved.", result);
}

async function getStudentPerformance(req, res) {
  const result = await analyticsService.getInstructorStudentPerformance(
    req.params.courseId,
    req.params.studentId,
    req.user
  );
  return ApiResponse.success(res, 200, "Student performance details retrieved.", result);
}

async function getStudentAnalytics(req, res) {
  const result = await analyticsService.getStudentLearningAnalytics(req.user, {
    range: req.query.range,
  });
  return ApiResponse.success(res, 200, "Student learning analytics retrieved.", result);
}

async function getAdminAnalytics(req, res) {
  const result = await analyticsService.getAdminPlatformAnalytics({
    range: req.query.range,
    page: req.query.page,
    limit: req.query.limit,
  });
  return ApiResponse.success(res, 200, "Platform analytics retrieved.", result);
}

module.exports = {
  getInstructorAnalytics,
  listCourseStudents,
  getStudentPerformance,
  getStudentAnalytics,
  getAdminAnalytics,
};
