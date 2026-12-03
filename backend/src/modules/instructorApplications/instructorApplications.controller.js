const instructorApplicationsService = require("./instructorApplications.service");
const ApiResponse = require("../../utils/apiResponse");

async function submitApplication(req, res) {
  const application = await instructorApplicationsService.submitApplication({
    user: req.user,
    body: req.body,
  });

  return ApiResponse.success(
    res,
    201,
    "Your instructor application has been submitted successfully and is awaiting review.",
    application
  );
}

async function listApplications(req, res) {
  const { status, search, page, limit } = req.query;
  const result = await instructorApplicationsService.listApplications({
    status,
    search,
    page,
    limit,
  });

  return ApiResponse.success(
    res,
    200,
    "Instructor applications retrieved successfully.",
    result.applications,
    result.pagination
  );
}

async function getApplicationById(req, res) {
  const { id } = req.params;
  const application = await instructorApplicationsService.getApplicationById(id);

  return ApiResponse.success(
    res,
    200,
    "Instructor application retrieved successfully.",
    application
  );
}

async function approveApplication(req, res) {
  const { id } = req.params;
  const { note, password, confirmPassword } = req.body;

  const result = await instructorApplicationsService.approveApplication({
    id,
    adminUser: req.user,
    note,
    password,
    confirmPassword,
  });

  return ApiResponse.success(
    res,
    200,
    "Instructor application approved successfully. Instructor role and password have been set.",
    result
  );
}

async function rejectApplication(req, res) {
  const { id } = req.params;
  const { note } = req.body;

  const application = await instructorApplicationsService.rejectApplication({
    id,
    adminUser: req.user,
    note,
  });

  return ApiResponse.success(
    res,
    200,
    "Instructor application rejected.",
    application
  );
}

module.exports = {
  submitApplication,
  listApplications,
  getApplicationById,
  approveApplication,
  rejectApplication,
};
