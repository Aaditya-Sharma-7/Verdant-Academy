const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const { InstructorApplication } = require("../src/models/InstructorApplication.model");
const Session = require("../src/models/Session.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES } = require("../src/config/constants.config");

describe("Feature Test: Admin Sets Instructor Password During Approval", () => {
  let adminCookie = null;
  let studentCookie = null;
  let newApplicantAppId = null;
  let existingStudentAppId = null;
  const newApplicantEmail = "test.applicant.pass@verdantacademy.com";
  const existingStudentEmail = "test.student.to.instructor@verdantacademy.com";
  const studentInitialPass = "InitialPass123!";
  const instructorAdminSetPass = "NewInstructorPass2026!";

  before(async () => {
    await seedAdmin();
    await connectDatabase();

    // 1. Admin login
    const adminLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
        expectedRole: USER_ROLES.ADMIN,
      });
    assert.equal(adminLoginRes.status, 200);
    adminCookie = adminLoginRes.headers["set-cookie"][0];

    // 2. Student registration
    await User.deleteOne({ email: existingStudentEmail });
    await InstructorApplication.deleteMany({
      email: { $in: [newApplicantEmail, existingStudentEmail] },
    });

    const studentRegisterRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Existing Student Applicant",
        email: existingStudentEmail,
        password: studentInitialPass,
      });
    assert.equal(studentRegisterRes.status, 201);
    studentCookie = studentRegisterRes.headers["set-cookie"][0];

    // 3. Create Application 1: Brand new applicant (not an existing user)
    const app1Res = await request(app)
      .post("/api/v1/instructor-applications")
      .send({
        fullName: "New Instructor Applicant",
        email: newApplicantEmail,
        phone: "+1 555-0199",
        professionalTitle: "Cloud Architecture Lead",
        experience: "8+ years managing distributed cloud infrastructure",
        skills: ["AWS", "Docker", "Kubernetes"],
        shortBio: "Senior cloud architect passionate about teaching modern systems.",
        whyTeach: "I want to share practical production patterns with engineers.",
      });
    assert.equal(app1Res.status, 201);
    newApplicantAppId = app1Res.body.data.id;

    // 4. Create Application 2: Existing student applicant (authenticated)
    const app2Res = await request(app)
      .post("/api/v1/instructor-applications")
      .set("Cookie", studentCookie)
      .send({
        fullName: "Existing Student Applicant",
        email: existingStudentEmail,
        phone: "+1 555-0188",
        professionalTitle: "React & TypeScript Specialist",
        experience: "5+ years enterprise front-end engineering",
        skills: ["React", "TypeScript", "Next.js"],
        shortBio: "Full-stack engineer eager to teach hands-on application design.",
        whyTeach: "I want to help junior developers transition into professional engineering.",
      });
    assert.equal(app2Res.status, 201);
    existingStudentAppId = app2Res.body.data.id;
  });

  after(async () => {
    await User.deleteMany({
      email: { $in: [newApplicantEmail, existingStudentEmail] },
    });
    await InstructorApplication.deleteMany({
      email: { $in: [newApplicantEmail, existingStudentEmail] },
    });
    await disconnectDatabase();
  });

  it("1. Unauthenticated request to approve application returns HTTP 404", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/instructor-applications/${newApplicantAppId}/approve`)
      .send({
        password: instructorAdminSetPass,
        confirmPassword: instructorAdminSetPass,
      });
    assert.equal(res.status, 404);
  });

  it("2. Student role attempting to approve application returns HTTP 404", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/instructor-applications/${newApplicantAppId}/approve`)
      .set("Cookie", studentCookie)
      .send({
        password: instructorAdminSetPass,
        confirmPassword: instructorAdminSetPass,
      });
    assert.equal(res.status, 404);
  });

  it("3. Reject approval if password is missing (HTTP 400)", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/instructor-applications/${newApplicantAppId}/approve`)
      .set("Cookie", adminCookie)
      .send({
        note: "Approving without password",
      });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /password/i);
  });

  it("4. Reject approval if password is shorter than 8 characters (HTTP 400)", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/instructor-applications/${newApplicantAppId}/approve`)
      .set("Cookie", adminCookie)
      .send({
        password: "short",
        confirmPassword: "short",
      });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /at least 8 characters/i);
  });

  it("5. Reject approval if password and confirmPassword do not match (HTTP 400)", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/instructor-applications/${newApplicantAppId}/approve`)
      .set("Cookie", adminCookie)
      .send({
        password: instructorAdminSetPass,
        confirmPassword: "DifferentPassword123!",
      });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /passwords do not match/i);
  });

  it("6. Successful approval with password setup for brand new applicant (HTTP 200)", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/instructor-applications/${newApplicantAppId}/approve`)
      .set("Cookie", adminCookie)
      .send({
        password: instructorAdminSetPass,
        confirmPassword: instructorAdminSetPass,
        note: "Verified credentials and confirmed teaching curriculum.",
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.application.status, "Approved");
    assert.equal(res.body.data.user.role, "instructor");
    assert.equal(res.body.data.user.status, "active");
    assert.equal(res.body.data.user.isNewUser, true);

    // Security check: passwords and hashes are NEVER returned in response
    assert.equal(res.body.data.user.password, undefined);
    assert.equal(res.body.data.application.password, undefined);

    // Verify application status in database
    const appDoc = await InstructorApplication.findById(newApplicantAppId);
    assert.equal(appDoc.status, "Approved");

    // Verify user in database has bcrypt-hashed password
    const userDoc = await User.findOne({ email: newApplicantEmail }).select("+password");
    assert.ok(userDoc);
    assert.ok(userDoc.password.startsWith("$2b$"));
    assert.notEqual(userDoc.password, instructorAdminSetPass);
  });

  it("7. Newly approved instructor can log in using configured password (HTTP 200)", async () => {
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: newApplicantEmail,
        password: instructorAdminSetPass,
      });

    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.success, true);
    assert.equal(loginRes.body.data.user.role, "instructor");
    assert.equal(loginRes.body.data.user.email, newApplicantEmail);
  });

  it("8. Attempting to approve an already-approved application is rejected (HTTP 400)", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/instructor-applications/${newApplicantAppId}/approve`)
      .set("Cookie", adminCookie)
      .send({
        password: "AnotherPassword123!",
        confirmPassword: "AnotherPassword123!",
      });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /already been approved/i);
  });

  it("9. Successful approval and password reset for existing student applicant (HTTP 200)", async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/instructor-applications/${existingStudentAppId}/approve`)
      .set("Cookie", adminCookie)
      .send({
        password: instructorAdminSetPass,
        confirmPassword: instructorAdminSetPass,
        note: "Promoted existing student to instructor.",
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.application.status, "Approved");
    assert.equal(res.body.data.user.role, "instructor");

    // Verify upgraded user in database
    const userDoc = await User.findOne({ email: existingStudentEmail });
    assert.equal(userDoc.role, "instructor");
    assert.equal(userDoc.status, "active");
  });

  it("10. Upgraded instructor can log in with new Admin-set password, old password fails", async () => {
    // Old student password fails with HTTP 401
    const oldLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: existingStudentEmail,
        password: studentInitialPass,
      });
    assert.equal(oldLoginRes.status, 401);

    // New password succeeds with HTTP 200
    const newLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: existingStudentEmail,
        password: instructorAdminSetPass,
      });
    assert.equal(newLoginRes.status, 200);
    assert.equal(newLoginRes.body.data.user.role, "instructor");
  });
});
