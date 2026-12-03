const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Session = require("../src/models/Session.model");
const Course = require("../src/models/Course.model");
const Category = require("../src/models/Category.model");
const ActivityLog = require("../src/models/ActivityLog.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, ACCOUNT_STATUS, COURSE_STATUS } = require("../src/config/constants.config");

describe("Phase 11 - Security, Stability & Operational Readiness Suite", () => {
  let adminCookie = null;
  let studentCookie = null;
  let studentUserId = null;
  let testCourse = null;
  let testCategory = null;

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

    // 2. Register & login a Student for session and password testing
    const studentEmail = "phase11.student@verdantacademy.com";
    await User.deleteOne({ email: studentEmail });
    const studentRegisterRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Phase11 Student",
        email: studentEmail,
        password: "StudentPass!2026",
      });
    studentCookie = studentRegisterRes.headers["set-cookie"][0];
    studentUserId = studentRegisterRes.body.data.user._id;

    // 3. Setup a sample Category & Course for audit log testing
    testCategory = await Category.findOne({ slug: "development" });
    if (!testCategory) {
      testCategory = await Category.create({
        name: "Development",
        slug: "development",
        status: "active",
      });
    }

    testCourse = await Course.create({
      title: "Phase 11 Security & Architecture Course",
      subtitle: "Hardened security course",
      description: "Testing activity logs and access",
      slug: "phase-11-security-architecture-course",
      instructor: studentUserId,
      category: testCategory._id,
      price: 0,
      status: COURSE_STATUS.SUBMITTED,
    });
  });

  after(async () => {
    if (testCourse) {
      await Course.deleteOne({ _id: testCourse._id });
    }
    await User.deleteOne({ email: "phase11.student@verdantacademy.com" });
    await disconnectDatabase();
  });

  describe("1. Defensive HTTP Headers & Security Configuration", () => {
    it("returns Helmet security headers on API responses", async () => {
      const res = await request(app).get("/api/v1/health");

      assert.equal(res.status, 200);
      assert.equal(res.headers["x-content-type-options"], "nosniff");
      assert.ok(res.headers["x-frame-options"] || res.headers["content-security-policy"]);
    });

    it("returns rate-limiting headers on API requests", async () => {
      const res = await request(app).get("/api/v1/health");

      assert.equal(res.status, 200);
      assert.ok(res.headers["x-ratelimit-limit"], "Must include X-RateLimit-Limit header");
      assert.ok(res.headers["x-ratelimit-remaining"] !== undefined, "Must include X-RateLimit-Remaining header");
    });
  });

  describe("2. NoSQL Injection Sanitization", () => {
    it("strips MongoDB operator keys ($ne, $gt) from incoming request body", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: { $ne: "nonexistent" },
          password: { $gt: "" },
        });

      // Because the NoSQL sanitizer stripped the $ operators, email becomes empty/undefined
      // which fails standard Joi validation cleanly with 400 Bad Request, rather than crashing or injecting
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.ok(res.body.message.includes("validation") || res.body.message.includes("email") || res.body.message.includes("Invalid"));
    });

    it("strips prohibited dot-notation keys and nested operators recursively", () => {
      const { sanitizeNoSql } = require("../src/middleware/sanitize.middleware");
      const maliciousPayload = {
        name: "Legit Name",
        "user.role": "admin",
        $where: "sleep(5000)",
        nested: {
          $gt: 0,
          "profile.status": "bypassed",
          safeField: "secure",
        },
        items: [
          { $regex: ".*" },
          { clean: true },
        ],
      };

      sanitizeNoSql(maliciousPayload);

      assert.equal(maliciousPayload.name, "Legit Name");
      assert.equal(maliciousPayload["user.role"], undefined);
      assert.equal(maliciousPayload.$where, undefined);
      assert.equal(maliciousPayload.nested.$gt, undefined);
      assert.equal(maliciousPayload.nested["profile.status"], undefined);
      assert.equal(maliciousPayload.nested.safeField, "secure");
      assert.equal(maliciousPayload.items[0].$regex, undefined);
      assert.equal(maliciousPayload.items[1].clean, true);
    });
  });

  describe("3. Multi-Device Session Management & Granular Revocation", () => {
    let secondCookie = null;
    let secondSessionId = null;

    it("lists active sessions for current user and indicates current session", async () => {
      // Create a second login session for the same student
      const secondLoginRes = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "phase11.student@verdantacademy.com",
          password: "StudentPass!2026",
          expectedRole: USER_ROLES.STUDENT,
        });

      assert.equal(secondLoginRes.status, 200);
      secondCookie = secondLoginRes.headers["set-cookie"][0];

      // Retrieve active sessions using the second cookie
      const sessionsRes = await request(app)
        .get("/api/v1/auth/sessions")
        .set("Cookie", secondCookie);

      assert.equal(sessionsRes.status, 200);
      assert.equal(sessionsRes.body.success, true);
      assert.ok(Array.isArray(sessionsRes.body.data));
      assert.ok(sessionsRes.body.data.length >= 2, "Student should have at least 2 active sessions");

      const currentSession = sessionsRes.body.data.find((s) => s.isCurrent === true);
      assert.ok(currentSession, "Must indicate which session is current");

      const otherSession = sessionsRes.body.data.find((s) => s.isCurrent === false);
      assert.ok(otherSession, "Must have an alternate active session");
      secondSessionId = otherSession.id;
    });

    it("revokes a specific session by ID without affecting other active sessions", async () => {
      const revokeRes = await request(app)
        .delete(`/api/v1/auth/sessions/${secondSessionId}`)
        .set("Cookie", secondCookie);

      assert.equal(revokeRes.status, 200);
      assert.equal(revokeRes.body.success, true);

      // Verify revoked session can no longer access /api/v1/auth/me
      const revokedAccessRes = await request(app)
        .get("/api/v1/auth/me")
        .set("Cookie", studentCookie); // studentCookie was the older one we just revoked

      assert.equal(revokedAccessRes.status, 401);

      // Verify the active secondCookie still functions
      const activeAccessRes = await request(app)
        .get("/api/v1/auth/me")
        .set("Cookie", secondCookie);

      assert.equal(activeAccessRes.status, 200);
      assert.equal(activeAccessRes.body.data.user.email, "phase11.student@verdantacademy.com");
    });

    it("revokes all sessions on logout-all endpoint", async () => {
      const logoutAllRes = await request(app)
        .post("/api/v1/auth/logout-all")
        .set("Cookie", secondCookie);

      assert.equal(logoutAllRes.status, 200);
      assert.equal(logoutAllRes.body.success, true);

      // Verify secondCookie is now also invalidated
      const meRes = await request(app)
        .get("/api/v1/auth/me")
        .set("Cookie", secondCookie);

      assert.equal(meRes.status, 401);
    });
  });

  describe("4. Activity Logging on Critical Operations", () => {
    it("records an ActivityLog when an admin approves a course", async () => {
      const approveRes = await request(app)
        .patch(`/api/v1/courses/admin/${testCourse._id}/approve`)
        .set("Cookie", adminCookie);

      assert.equal(approveRes.status, 200);

      const log = await ActivityLog.findOne({
        target: testCourse._id,
        action: "COURSE_APPROVED",
      });

      assert.ok(log, "Must record COURSE_APPROVED activity log");
      assert.equal(log.targetModel, "Course");
      assert.equal(log.metadata.title, testCourse.title);
    });

    it("records an ActivityLog when a user changes password without exposing secret credentials", async () => {
      // Log in again to get active session
      const loginRes = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "phase11.student@verdantacademy.com",
          password: "StudentPass!2026",
          expectedRole: USER_ROLES.STUDENT,
        });

      const freshCookie = loginRes.headers["set-cookie"][0];

      const changePassRes = await request(app)
        .post("/api/v1/auth/change-password")
        .set("Cookie", freshCookie)
        .send({
          currentPassword: "StudentPass!2026",
          newPassword: "BrandNewPass!2026",
        });

      assert.equal(changePassRes.status, 200);

      const log = await ActivityLog.findOne({
        actor: studentUserId,
        action: "PASSWORD_CHANGED",
      });

      assert.ok(log, "Must record PASSWORD_CHANGED activity log");
      assert.equal(log.metadata.currentPassword, undefined, "Must NOT record plaintext current password");
      assert.equal(log.metadata.newPassword, undefined, "Must NOT record plaintext new password");
      assert.equal(log.metadata.password, undefined, "Must NOT record any password field");
    });
  });

  describe("5. Error Handling & Mongoose CastError Sanitization", () => {
    it("handles invalid ObjectId formats gracefully with 400 Bad Request instead of 500 crash", async () => {
      const res = await request(app).get("/api/v1/courses/not-a-valid-object-id-12345");

      // Should return either 404 (slug not found) or 400 (invalid format), never an unhandled 500 crash
      assert.notEqual(res.status, 500);
      assert.equal(res.body.success, false);
      assert.ok(res.body.message);
    });

    it("masks internal error messages in production mode", async () => {
      // errorHandler sanitizes stack traces when NODE_ENV === 'production'
      const originalEnv = env.NODE_ENV;
      const originalIsProd = env.isProduction;

      try {
        const errorHandler = require("../src/middleware/errorHandler.middleware");
        let capturedStatus = null;
        let capturedBody = null;

        const fakeRes = {
          status: (code) => {
            capturedStatus = code;
            return fakeRes;
          },
          json: (data) => {
            capturedBody = data;
            return fakeRes;
          },
        };

        const unexpectedError = new Error("Database cluster connection failed at line 42 with secret key XYZ");
        unexpectedError.statusCode = 500;

        // Force production check
        process.env.NODE_ENV = "production";

        errorHandler(unexpectedError, {}, fakeRes, () => {});

        assert.equal(capturedStatus, 500);
        assert.equal(capturedBody.success, false);
        assert.equal(capturedBody.message, "An unexpected internal server error occurred. Please try again later.");
        assert.equal(capturedBody.stack, undefined, "Stack trace must be omitted in production");
      } finally {
        process.env.NODE_ENV = originalEnv;
      }
    });
  });
});
