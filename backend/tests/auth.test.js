const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Session = require("../src/models/Session.model");
const PasswordReset = require("../src/models/PasswordReset.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { createRateLimiter } = require("../src/middleware/rateLimiter.middleware");
const { hashToken } = require("../src/utils/token");

describe("Phase 3 - Authentication & Session Management Suite", () => {
  before(async () => {
    await seedAdmin();
    await connectDatabase();
  });

  after(async () => {
    await disconnectDatabase();
  });

  const testStudent = {
    name: "Phase3 Student",
    email: "phase3.student@verdantacademy.com",
    password: "StudentSecure!2026",
  };

  const testInstructor = {
    name: "Phase3 Instructor",
    email: "phase3.instructor@verdantacademy.com",
    password: "InstructorTemp!2026",
  };

  it("1. Student registration creates account, forces role='student', and issues session cookie", async () => {
    await User.deleteOne({ email: testStudent.email });

    // Client attempts to sneak in role="admin"
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: testStudent.name,
        email: testStudent.email,
        password: testStudent.password,
        role: "admin", // Must be safely ignored
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, "student", "Role must be forced to 'student'");
    assert.equal(res.body.data.user.email, testStudent.email);
    assert.equal(res.body.data.user.password, undefined, "Password must not be returned");

    // Verify session cookie
    const cookies = res.headers["set-cookie"];
    assert.ok(cookies, "Cookie header must be present");
    const sessionCookie = cookies.find((c) => c.startsWith(`${env.SESSION_COOKIE_NAME}=`));
    assert.ok(sessionCookie, "Session cookie must be set");
    assert.ok(sessionCookie.includes("HttpOnly"), "Session cookie must be HttpOnly");
  });

  it("2. Student registration rejects duplicate email with HTTP 409", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Duplicate User",
        email: testStudent.email,
        password: "AnotherPassword123",
      });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes("already exists"));
  });

  it("3. Student registration validates input and rejects short passwords", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "A",
        email: "not-an-email",
        password: "123",
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors));
    assert.ok(res.body.errors.length >= 2);
  });

  it("4. Login validates credentials for seeded Admin account", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
        expectedRole: "admin",
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, "admin");
    assert.equal(res.body.data.user.password, undefined);

    const cookies = res.headers["set-cookie"];
    assert.ok(cookies);
    assert.ok(cookies.some((c) => c.startsWith(`${env.SESSION_COOKIE_NAME}=`)));
  });

  it("5. Login fails with HTTP 401 on wrong password and generic message", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: env.ADMIN_EMAIL,
        password: "IncorrectPassword!999",
      });

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, "Invalid email or password.");
  });

  it("6. Login enforces role restrictions (Student cannot log in through Admin channel)", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testStudent.email,
        password: testStudent.password,
        expectedRole: "admin",
      });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes("Access denied"));
  });

  it("7. Login rejects suspended and deactivated accounts with HTTP 403", async () => {
    const suspendedEmail = "suspended.user@verdantacademy.com";
    await User.deleteOne({ email: suspendedEmail });
    await User.create({
      name: "Suspended User",
      email: suspendedEmail,
      password: "ValidPassword!123",
      role: "student",
      status: "suspended",
    });

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: suspendedEmail,
        password: "ValidPassword!123",
      });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes("suspended"));

    await User.deleteOne({ email: suspendedEmail });
  });

  it("8. GET /api/v1/auth/me returns authenticated user using session cookie", async () => {
    // 1. Log in as student to get session cookie
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testStudent.email,
        password: testStudent.password,
      });

    const sessionCookie = loginRes.headers["set-cookie"][0];

    // 2. Fetch /auth/me with cookie
    const meRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", sessionCookie);

    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.success, true);
    assert.equal(meRes.body.data.user.email, testStudent.email);
    assert.equal(meRes.body.data.user.role, "student");
    assert.equal(meRes.body.data.user.password, undefined);
  });

  it("9. GET /api/v1/auth/me rejects unauthenticated requests with HTTP 401", async () => {
    const res = await request(app).get("/api/v1/auth/me");

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes("Authentication required"));
  });

  it("10. POST /api/v1/auth/logout invalidates session server-side and clears cookie", async () => {
    // 1. Log in
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testStudent.email,
        password: testStudent.password,
      });

    const sessionCookie = loginRes.headers["set-cookie"][0];

    // 2. Log out
    const logoutRes = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", sessionCookie);

    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.body.success, true);

    // 3. Verify subsequent /auth/me request fails
    const meRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", sessionCookie);

    assert.equal(meRes.status, 401);
  });

  it("11. POST /api/v1/auth/change-password updates password and clears mustChangePassword", async () => {
    // Provision test instructor with mustChangePassword: true
    await User.deleteOne({ email: testInstructor.email });
    const instructor = await User.create({
      name: testInstructor.name,
      email: testInstructor.email,
      password: testInstructor.password,
      role: "instructor",
      status: "active",
      mustChangePassword: true,
    });

    // Log in as instructor
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testInstructor.email,
        password: testInstructor.password,
      });

    assert.equal(loginRes.body.data.mustChangePassword, true);
    const sessionCookie = loginRes.headers["set-cookie"][0];

    // Change password
    const newInstructorPassword = "NewInstructorSecure!2026";
    const changeRes = await request(app)
      .post("/api/v1/auth/change-password")
      .set("Cookie", sessionCookie)
      .send({
        currentPassword: testInstructor.password,
        newPassword: newInstructorPassword,
        confirmPassword: newInstructorPassword,
      });

    assert.equal(changeRes.status, 200);
    assert.equal(changeRes.body.success, true);

    // Verify instructor record in DB: mustChangePassword is now false
    const updatedInstructor = await User.findById(instructor._id);
    assert.equal(updatedInstructor.mustChangePassword, false);

    // Verify login with new password succeeds
    const newLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testInstructor.email,
        password: newInstructorPassword,
      });
    assert.equal(newLoginRes.status, 200);
    assert.equal(newLoginRes.body.data.mustChangePassword, false);

    // Old password should fail
    const oldLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testInstructor.email,
        password: testInstructor.password,
      });
    assert.equal(oldLoginRes.status, 401);

    await User.deleteOne({ email: testInstructor.email });
  });

  it("12. Forgot and Reset password flow works with single-use expiring token", async () => {
    // 1. Request password reset via public endpoint
    const forgotRes = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({ email: testStudent.email });

    assert.equal(forgotRes.status, 200);
    assert.equal(forgotRes.body.success, true);
    assert.ok(forgotRes.body.message.includes("instructions have been sent"));
    // Ensure tokens are NEVER leaked in response payload
    assert.equal(forgotRes.body.data.token, undefined);
    assert.equal(forgotRes.body.data.resetToken, undefined);

    // 2. Locate user and generate test reset token in MongoDB
    const studentUser = await User.findOne({ email: testStudent.email });
    assert.ok(studentUser, "Student user should exist");

    await PasswordReset.deleteMany({ userId: studentUser._id });

    const rawResetToken = "test-opaque-reset-" + Date.now() + "-" + Math.random().toString(36).substring(2);
    const hashedToken = hashToken(rawResetToken);

    await PasswordReset.create({
      userId: studentUser._id,
      tokenHash: hashedToken,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 mins
      isUsed: false,
    });

    const newStudentPassword = "ResetStudentNewPass!2026";

    // 3. Consume token to reset password
    const resetRes = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({
        token: rawResetToken,
        newPassword: newStudentPassword,
        confirmPassword: newStudentPassword,
      });

    assert.equal(resetRes.status, 200);
    assert.equal(resetRes.body.success, true);
    assert.ok(resetRes.body.message.includes("successfully"));

    // 4. Verify login with newly reset password works
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testStudent.email,
        password: newStudentPassword,
      });
    assert.equal(loginRes.status, 200);

    // 5. Verify token reuse fails (single-use enforcement)
    const reuseRes = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({
        token: rawResetToken,
        newPassword: "AnotherPassword123!",
        confirmPassword: "AnotherPassword123!",
      });

    assert.equal(reuseRes.status, 400);
    assert.equal(reuseRes.body.success, false);
    assert.ok(reuseRes.body.message.includes("Invalid or expired"));

    // 6. Verify expired token fails
    const expiredRawToken = "expired-token-" + Date.now();
    await PasswordReset.create({
      userId: studentUser._id,
      tokenHash: hashToken(expiredRawToken),
      expiresAt: new Date(Date.now() - 1000), // In the past
      isUsed: false,
    });

    const expiredRes = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({
        token: expiredRawToken,
        newPassword: "AnotherPassword123!",
        confirmPassword: "AnotherPassword123!",
      });

    assert.equal(expiredRes.status, 400);
    assert.equal(expiredRes.body.success, false);
    assert.ok(expiredRes.body.message.includes("Invalid or expired"));

    await PasswordReset.deleteMany({ userId: studentUser._id });
    await User.deleteOne({ email: testStudent.email });
  });

  it("13. Rate limiter triggers HTTP 429 when threshold exceeded", async () => {
    const customLimiter = createRateLimiter({
      windowMs: 60000,
      max: 3,
      message: "Rate limit reached",
    });

    let limitTriggered = false;
    const mockReq = {
      baseUrl: "/test",
      path: "/limit",
      ip: "192.168.1.100",
      headers: {},
      socket: {},
    };
    const mockRes = {
      setHeader: () => {},
    };

    // 1st request
    customLimiter(mockReq, mockRes, () => {});
    // 2nd request
    customLimiter(mockReq, mockRes, () => {});
    // 3rd request
    customLimiter(mockReq, mockRes, () => {});
    // 4th request (exceeds limit 3)
    customLimiter(mockReq, mockRes, (err) => {
      if (err && err.statusCode === 429) {
        limitTriggered = true;
      }
    });

    assert.equal(limitTriggered, true, "Rate limiter must return HTTP 429 when max is exceeded");
  });
});
