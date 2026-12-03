const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Session = require("../src/models/Session.model");
const ActivityLog = require("../src/models/ActivityLog.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, ACCOUNT_STATUS } = require("../src/config/constants.config");

describe("Phase 4 - Role Authorization & Admin Management Suite", () => {
  let adminCookie = null;
  let studentCookie = null;
  let instructorCookie = null;
  let studentUserId = null;

  before(async () => {
    await seedAdmin();
    await connectDatabase();

    // 1. Log in as seeded Admin
    const adminLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
        expectedRole: USER_ROLES.ADMIN,
      });
    adminCookie = adminLoginRes.headers["set-cookie"][0];

    // 2. Create and log in as a Student
    const studentEmail = "phase4.student@verdantacademy.com";
    await User.deleteOne({ email: studentEmail });
    const studentRegisterRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Phase4 Student",
        email: studentEmail,
        password: "StudentPass!2026",
      });
    studentCookie = studentRegisterRes.headers["set-cookie"][0];
    studentUserId = studentRegisterRes.body.data.user._id;

    // 3. Create and log in as an Instructor
    const instructorEmail = "phase4.existing.instructor@verdantacademy.com";
    await User.deleteOne({ email: instructorEmail });
    await User.create({
      name: "Phase4 Instructor",
      email: instructorEmail,
      password: "InstructorPass!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    const instructorLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: instructorEmail,
        password: "InstructorPass!2026",
      });
    instructorCookie = instructorLoginRes.headers["set-cookie"][0];
  });

  after(async () => {
    await User.deleteMany({
      email: {
        $in: [
          "phase4.student@verdantacademy.com",
          "phase4.existing.instructor@verdantacademy.com",
          "provisioned.instructor@verdantacademy.com",
        ],
      },
    });
    await disconnectDatabase();
  });

  it("1. Unauthenticated request to /admin/users is rejected with HTTP 404", async () => {
    const res = await request(app).get("/api/v1/admin/users");
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("2. Student role calling /admin/users is rejected with HTTP 404", async () => {
    const res = await request(app)
      .get("/api/v1/admin/users")
      .set("Cookie", studentCookie);

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("3. Instructor role calling /admin/users is rejected with HTTP 404", async () => {
    const res = await request(app)
      .get("/api/v1/admin/users")
      .set("Cookie", instructorCookie);

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("4. Admin role calling /admin/users succeeds with paginated list and no passwords", async () => {
    const res = await request(app)
      .get("/api/v1/admin/users?page=1&limit=10")
      .set("Cookie", adminCookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
    assert.ok(res.body.data.length >= 1);
    assert.ok(res.body.meta);
    assert.equal(res.body.meta.currentPage, 1);

    // Verify passwords are completely redacted from all records
    for (const user of res.body.data) {
      assert.equal(user.password, undefined);
    }
  });

  it("5. Admin can search and filter users by role and status", async () => {
    const resRole = await request(app)
      .get("/api/v1/admin/users?role=student")
      .set("Cookie", adminCookie);

    assert.equal(resRole.status, 200);
    for (const user of resRole.body.data) {
      assert.equal(user.role, "student");
    }

    const resSearch = await request(app)
      .get("/api/v1/admin/users?search=phase4.student")
      .set("Cookie", adminCookie);

    assert.equal(resSearch.status, 200);
    assert.ok(resSearch.body.data.length >= 1);
    assert.equal(resSearch.body.data[0].email, "phase4.student@verdantacademy.com");
  });

  it("6. Admin can view a single user's profile and active session count", async () => {
    const res = await request(app)
      .get(`/api/v1/admin/users/${studentUserId}`)
      .set("Cookie", adminCookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.email, "phase4.student@verdantacademy.com");
    assert.equal(res.body.data.user.password, undefined);
    assert.ok(typeof res.body.data.activeSessionsCount === "number");
  });

  it("7. Student and Instructor cannot provision new instructor accounts", async () => {
    const payload = {
      name: "Illicit Instructor",
      email: "illicit@verdantacademy.com",
      password: "TempPassword!123",
    };

    const studentRes = await request(app)
      .post("/api/v1/admin/instructors")
      .set("Cookie", studentCookie)
      .send(payload);
    assert.equal(studentRes.status, 404);

    const instructorRes = await request(app)
      .post("/api/v1/admin/instructors")
      .set("Cookie", instructorCookie)
      .send(payload);
    assert.equal(instructorRes.status, 404);
  });

  it("8. Admin can provision a new Instructor with mustChangePassword=true and audit log", async () => {
    const newInstructorEmail = "provisioned.instructor@verdantacademy.com";
    await User.deleteOne({ email: newInstructorEmail });

    const res = await request(app)
      .post("/api/v1/admin/instructors")
      .set("Cookie", adminCookie)
      .send({
        name: "Dr. Evelyn Reed",
        email: newInstructorEmail,
        password: "TempInstructorPass!2026",
        headline: "Lead Machine Learning Researcher",
        bio: "Specializing in deep learning and NLP architectures.",
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.instructor.role, "instructor");
    assert.equal(res.body.data.instructor.mustChangePassword, true);
    assert.equal(res.body.data.instructor.password, undefined);

    // Verify instructor can log in, and mustChangePassword is true
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: newInstructorEmail,
        password: "TempInstructorPass!2026",
      });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.data.mustChangePassword, true);

    // Verify activity log was created
    const log = await ActivityLog.findOne({
      action: "INSTRUCTOR_PROVISIONED",
      target: res.body.data.instructor._id,
    });
    assert.ok(log, "Audit log must record INSTRUCTOR_PROVISIONED");
    assert.equal(log.metadata.email, newInstructorEmail);
    assert.equal(log.metadata.password, undefined, "Passwords must never appear in audit logs");
  });

  it("9. Admin updating user status to suspended immediately revokes all active sessions", async () => {
    // 1. Verify student can access /auth/me with active session
    const checkMeRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", studentCookie);
    assert.equal(checkMeRes.status, 200);

    // 2. Admin suspends student
    const suspendRes = await request(app)
      .patch(`/api/v1/admin/users/${studentUserId}/status`)
      .set("Cookie", adminCookie)
      .send({
        status: "suspended",
        reason: "Violation of academic honesty policy",
      });

    assert.equal(suspendRes.status, 200);
    assert.equal(suspendRes.body.data.user.status, "suspended");
    assert.ok(suspendRes.body.data.sessionsRevoked >= 1);

    // 3. Verify student's old session cookie is now rejected with HTTP 401
    const postSuspendRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", studentCookie);
    assert.equal(postSuspendRes.status, 401);

    // 4. Verify login attempts by suspended student are rejected with HTTP 403
    const loginAttemptRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: "phase4.student@verdantacademy.com",
        password: "StudentPass!2026",
      });
    assert.equal(loginAttemptRes.status, 403);
    assert.ok(loginAttemptRes.body.message.includes("suspended"));

    // 5. Admin reactivates student
    const reactivateRes = await request(app)
      .patch(`/api/v1/admin/users/${studentUserId}/status`)
      .set("Cookie", adminCookie)
      .send({
        status: "active",
        reason: "Appeal granted",
      });
    assert.equal(reactivateRes.status, 200);
    assert.equal(reactivateRes.body.data.user.status, "active");
  });

  it("10. Safety check: Admin cannot suspend their own active account", async () => {
    const adminUser = await User.findOne({ email: env.ADMIN_EMAIL });

    const selfSuspendRes = await request(app)
      .patch(`/api/v1/admin/users/${adminUser._id}/status`)
      .set("Cookie", adminCookie)
      .send({
        status: "suspended",
      });

    assert.equal(selfSuspendRes.status, 400);
    assert.equal(selfSuspendRes.body.success, false);
    assert.ok(selfSuspendRes.body.message.includes("cannot suspend or deactivate their own"));
  });

  it("11. Admin can manually revoke user active sessions and view audit logs", async () => {
    // 1. Student logs in to get an active session
    const studentLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: "phase4.student@verdantacademy.com",
        password: "StudentPass!2026",
      });
    const freshCookie = studentLogin.headers["set-cookie"][0];

    // 2. Admin manually revokes student sessions
    const revokeRes = await request(app)
      .post(`/api/v1/admin/users/${studentUserId}/revoke-sessions`)
      .set("Cookie", adminCookie);

    assert.equal(revokeRes.status, 200);
    assert.equal(revokeRes.body.success, true);
    assert.ok(revokeRes.body.data.revokedCount >= 1);

    // 3. Verify fresh session is now revoked
    const testSessionRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", freshCookie);
    assert.equal(testSessionRes.status, 401);

    // 4. Verify admin can query activity logs
    const logsRes = await request(app)
      .get("/api/v1/admin/activity-logs?page=1&limit=10")
      .set("Cookie", adminCookie);

    assert.equal(logsRes.status, 200);
    assert.ok(Array.isArray(logsRes.body.data));
    assert.ok(logsRes.body.data.length >= 1);

    // Verify non-admins (e.g. instructor with active session) cannot query activity logs
    const nonAdminLogsRes = await request(app)
      .get("/api/v1/admin/activity-logs")
      .set("Cookie", instructorCookie);
    assert.equal(nonAdminLogsRes.status, 404);
    assert.equal(nonAdminLogsRes.body.success, false);
  });
});
