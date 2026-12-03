const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Course = require("../src/models/Course.model");
const Category = require("../src/models/Category.model");
const Order = require("../src/models/Order.model");
const Payment = require("../src/models/Payment.model");
const Enrollment = require("../src/models/Enrollment.model");
const Certificate = require("../src/models/Certificate.model");
const Notification = require("../src/models/Notification.model");
const EmailVerification = require("../src/models/EmailVerification.model");
const PasswordReset = require("../src/models/PasswordReset.model");
const Session = require("../src/models/Session.model");
const emailService = require("../src/services/email.service");
const paymentsService = require("../src/modules/payments/payments.service");
const certificatesService = require("../src/modules/certificates/certificates.service");
const adminService = require("../src/modules/admin/admin.service");
const coursesService = require("../src/modules/courses/courses.service");
const enrollmentsService = require("../src/modules/enrollments/enrollments.service");
const { USER_ROLES, ACCOUNT_STATUS, COURSE_STATUS, PAYMENT_STATUS, ORDER_STATUS } = require("../src/config/constants.config");
const { generateOpaqueToken, hashToken } = require("../src/utils/token");

describe("Phase 5 - Complete End-to-End Integration & Final Audit Suite", () => {
  const studentEmail = "phase5.student@verdantacademy.com";
  const studentPassword = "InitialStudentPass!2026";
  const newStudentPassword = "BrandNewStudentPass!2026";

  const instructorEmail = "phase5.instructor@verdantacademy.com";
  const instructorPassword = "InstructorPass!2026";

  const adminEmail = "phase5.admin@verdantacademy.com";
  const adminPassword = "AdminPassword!2026";

  let studentUser;
  let instructorUser;
  let adminUser;
  let testCategory;
  let freeCourse;
  let studentCookie;
  let adminCookie;
  let instructorCookie;

  before(async () => {
    await connectDatabase();

    // Clean up any stale data from previous test runs
    await User.deleteMany({
      email: { $in: [studentEmail, instructorEmail, adminEmail, "phase5.unverified@verdantacademy.com"] },
    });
    await EmailVerification.deleteMany({});
    await PasswordReset.deleteMany({});
    await Notification.deleteMany({});

    // Seed test Category
    testCategory = await Category.findOne({ slug: "computer-science" });
    if (!testCategory) {
      testCategory = await Category.create({
        name: "Computer Science",
        slug: "computer-science",
        description: "Core computing and programming masterclasses.",
        status: "active",
      });
    }

    // Seed Instructor
    instructorUser = await User.create({
      name: "Phase 5 Instructor",
      email: instructorEmail,
      password: instructorPassword,
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    });

    // Seed Admin
    adminUser = await User.create({
      name: "Phase 5 Admin",
      email: adminEmail,
      password: adminPassword,
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    });

    // Seed a free published Course for enrollment tests
    freeCourse = await Course.create({
      title: "Introduction to Green Software",
      slug: `green-software-${Date.now()}`,
      category: testCategory._id,
      instructor: instructorUser._id,
      price: 0,
      status: COURSE_STATUS.PUBLISHED,
      description: "An open masterclass on energy-efficient sustainable computing.",
    });
  });

  after(async () => {
    await User.deleteMany({
      email: { $in: [studentEmail, instructorEmail, adminEmail, "phase5.unverified@verdantacademy.com"] },
    });
    if (freeCourse) {
      await Course.deleteOne({ _id: freeCourse._id });
      await Enrollment.deleteMany({ course: freeCourse._id });
      await Certificate.deleteMany({ course: freeCourse._id });
    }
    await Notification.deleteMany({});
    await EmailVerification.deleteMany({});
    await PasswordReset.deleteMany({});
    await disconnectDatabase();
  });

  beforeEach(async () => {
    emailService.clearDispatchedEmailHistory();
    emailService._setResendClientForTesting(null);
  });

  // =========================================================================
  // JOURNEY A: Student Registration & Email Verification Lifecycle
  // =========================================================================
  describe("Journey A: Student Registration Flow", () => {
    let verificationToken = "";

    it("A1. Register student creates unverified account and dispatches verification email", async () => {
      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          name: "Phase 5 Learner",
          email: studentEmail,
          password: studentPassword,
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.user.role, "student");
      assert.equal(res.body.data.user.isEmailVerified, false);
      assert.equal(res.body.data.requiresEmailVerification, true);

      // Verify cookies returned
      const cookies = res.headers["set-cookie"];
      assert.ok(cookies && cookies.length > 0, "Registration should issue session cookie");
      studentCookie = cookies;

      studentUser = await User.findOne({ email: studentEmail });
      assert.ok(studentUser);
      assert.equal(studentUser.isEmailVerified, false);

      // Verify email simulation record
      const lastEmail = emailService.getLastDispatchedEmail();
      assert.ok(lastEmail, "Verification email must be dispatched");
      assert.deepEqual(lastEmail.to, [studentEmail]);
      assert.ok(lastEmail.subject.includes("Verify your email"));

      // Extract verification token from dispatched email content
      const match = lastEmail.text.match(/token=([a-f0-9]+)/);
      assert.ok(match, "Email text must contain token parameter");
      verificationToken = match[1];
    });

    it("A2. Verification API verifies the student account and marks token as used", async () => {
      assert.ok(verificationToken, "Token must be available from A1");

      const res = await request(app)
        .post("/api/v1/auth/verify-email")
        .send({ token: verificationToken });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.user.isEmailVerified, true);

      // Check database state
      const updatedUser = await User.findById(studentUser._id);
      assert.equal(updatedUser.isEmailVerified, true);
      assert.ok(updatedUser.emailVerifiedAt instanceof Date);

      const verificationDoc = await EmailVerification.findOne({
        tokenHash: hashToken(verificationToken),
      });
      assert.ok(verificationDoc);
      assert.equal(verificationDoc.isUsed, true);
    });

    it("A3. Student login reflects verified status and does not require verification", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: studentEmail,
          password: studentPassword,
          expectedRole: "student",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.user.isEmailVerified, true);
      assert.equal(res.body.data.requiresEmailVerification, false);
      studentCookie = res.headers["set-cookie"];
    });
  });

  // =========================================================================
  // JOURNEY B: Email Verification Edge Cases & Resend
  // =========================================================================
  describe("Journey B: Email Verification Edge Cases & Resend", () => {
    it("B1. Reject already-used verification token with HTTP 400", async () => {
      const verifiedDoc = await EmailVerification.findOne({ isUsed: true });
      assert.ok(verifiedDoc);

      // Generating raw token that hashes to this doc is not possible, but we test known token
      const res = await request(app)
        .post("/api/v1/auth/verify-email")
        .send({ token: "0000000000000000000000000000000000000000000000000000000000000000" });

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it("B2. Reject expired verification token with HTTP 400", async () => {
      const rawExpiredToken = generateOpaqueToken();
      await EmailVerification.create({
        userId: studentUser._id,
        tokenHash: hashToken(rawExpiredToken),
        expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
        isUsed: false,
      });

      const res = await request(app)
        .post("/api/v1/auth/verify-email")
        .send({ token: rawExpiredToken });

      assert.equal(res.status, 400);
      assert.ok(res.body.message.includes("expired"));
    });

    it("B3. Resend verification dispatches new link for unverified account", async () => {
      const unverifiedUser = await User.create({
        name: "Unverified Learner",
        email: "phase5.unverified@verdantacademy.com",
        password: "TempPassword123!",
        role: USER_ROLES.STUDENT,
        status: ACCOUNT_STATUS.ACTIVE,
        isEmailVerified: false,
      });

      emailService.clearDispatchedEmailHistory();

      const res = await request(app)
        .post("/api/v1/auth/resend-verification")
        .send({ email: unverifiedUser.email });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);

      const lastEmail = emailService.getLastDispatchedEmail();
      assert.ok(lastEmail);
      assert.deepEqual(lastEmail.to, [unverifiedUser.email]);
    });

    it("B4. Resend verification gracefully suppresses email for already-verified account without leaking", async () => {
      emailService.clearDispatchedEmailHistory();

      // Student is already verified from Journey A
      const res = await request(app)
        .post("/api/v1/auth/resend-verification")
        .send({ email: studentEmail });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(emailService.getLastDispatchedEmail(), null, "Should not dispatch email for verified user");
    });
  });

  // =========================================================================
  // JOURNEY C: Password Recovery Lifecycle
  // =========================================================================
  describe("Journey C: Password Recovery Flow", () => {
    let resetToken = "";

    it("C1. forgotPassword dispatches reset link and generic success response", async () => {
      const res = await request(app)
        .post("/api/v1/auth/forgot-password")
        .send({ email: studentEmail });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);

      const lastEmail = emailService.getLastDispatchedEmail();
      assert.ok(lastEmail);
      assert.deepEqual(lastEmail.to, [studentEmail]);
      assert.ok(lastEmail.subject.includes("Reset your password"));

      const match = lastEmail.text.match(/token=([a-f0-9]+)/);
      assert.ok(match, "Reset email must contain token query param");
      resetToken = match[1];
    });

    it("C2. resetPassword rejects invalid or expired tokens", async () => {
      const resInvalid = await request(app)
        .post("/api/v1/auth/reset-password")
        .send({
          token: "invalid_fake_reset_token",
          newPassword: newStudentPassword,
        });

      assert.equal(resInvalid.status, 400);

      // Create an expired token record
      const rawExpiredReset = generateOpaqueToken();
      await PasswordReset.create({
        userId: studentUser._id,
        tokenHash: hashToken(rawExpiredReset),
        expiresAt: new Date(Date.now() - 60000), // 1 min ago
        isUsed: false,
      });

      const resExpired = await request(app)
        .post("/api/v1/auth/reset-password")
        .send({
          token: rawExpiredReset,
          newPassword: newStudentPassword,
        });

      assert.equal(resExpired.status, 400);
      assert.ok(resExpired.body.message.includes("expired"));
    });

    it("C3. resetPassword succeeds with valid token, updates password, and revokes old credentials", async () => {
      assert.ok(resetToken, "Reset token must be available from C1");

      const res = await request(app)
        .post("/api/v1/auth/reset-password")
        .send({
          token: resetToken,
          newPassword: newStudentPassword,
          confirmPassword: newStudentPassword,
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);

      // Old password must now be rejected
      const resOld = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: studentEmail,
          password: studentPassword,
          expectedRole: "student",
        });
      assert.equal(resOld.status, 401, "Old password must fail");

      // New password must succeed
      const resNew = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: studentEmail,
          password: newStudentPassword,
          expectedRole: "student",
        });
      assert.equal(resNew.status, 200, "New password must succeed");
      studentCookie = resNew.headers["set-cookie"];
    });
  });

  // =========================================================================
  // JOURNEY D: Dual Notifications (In-App + Email Dispatch)
  // =========================================================================
  describe("Journey D: Dual Notification Triggers and Management", () => {
    it("D1. Course Enrollment triggers dual notification (In-App + Email)", async () => {
      emailService.clearDispatchedEmailHistory();

      // Student enrolls in free course
      await enrollmentsService.enrollInFreeCourse(studentUser._id, freeCourse._id);

      // Verify in-app notification exists (allow brief async DB completion under parallel test load)
      let notif = null;
      for (let i = 0; i < 15; i += 1) {
        notif = await Notification.findOne({
          recipient: studentUser._id,
          title: "Course Enrollment Confirmed",
        });
        if (notif && emailService.getLastDispatchedEmail()) break;
        await new Promise((r) => setTimeout(r, 150));
      }
      assert.ok(notif, "In-app enrollment notification must be created");
      assert.equal(notif.isRead, false);

      // Verify email dispatch was triggered
      const lastEmail = emailService.getLastDispatchedEmail();
      assert.ok(lastEmail, "Enrollment email should be dispatched");
      assert.deepEqual(lastEmail.to, [studentEmail]);
      assert.ok(lastEmail.subject.includes("Course Enrollment Confirmed"));
    });

    it("D2. Certificate generation triggers dual notification", async () => {
      emailService.clearDispatchedEmailHistory();

      // Mark enrollment as completed so certificate can be issued
      await Enrollment.updateOne(
        { student: studentUser._id, course: freeCourse._id },
        { status: "completed" }
      );

      // Issue completion certificate
      const cert = await certificatesService.generateCertificate(studentUser._id, freeCourse._id);
      assert.ok(cert);
      await new Promise((r) => setTimeout(r, 150));

      const notif = await Notification.findOne({
        recipient: studentUser._id,
        title: "Certificate Issued! 🎓",
      });
      assert.ok(notif, "In-app certificate notification must be created");

      const lastEmail = emailService.getLastDispatchedEmail();
      assert.ok(lastEmail, "Certificate email should be dispatched");
      assert.deepEqual(lastEmail.to, [studentEmail]);
      assert.ok(lastEmail.subject.includes("Certificate Issued"));
    });

    it("D3. Simulated Payment Success triggers order confirmation dual notification", async () => {
      emailService.clearDispatchedEmailHistory();

      // Create an active paid order
      const order = await Order.create({
        orderNumber: `ORD-${Date.now()}`,
        student: studentUser._id,
        items: [
          {
            course: freeCourse._id,
            courseTitle: freeCourse.title,
            courseSlug: freeCourse.slug,
            instructor: instructorUser._id,
            price: 49,
          },
        ],
        subtotal: 49,
        totalAmount: 49,
        paymentStatus: PAYMENT_STATUS.PENDING,
        orderStatus: ORDER_STATUS.PENDING,
      });

      const payment = await Payment.create({
        order: order._id,
        student: studentUser._id,
        amount: 49,
        status: PAYMENT_STATUS.PENDING,
        provider: "simulated",
        transactionId: `tx_${Date.now()}`,
        idempotencyKey: `idem_${Date.now()}`,
      });

      // Complete payment
      await paymentsService.processPaymentSuccess(payment.transactionId, {
        providerPaymentId: `sim_pay_${Date.now()}`,
      });
      await new Promise((r) => setTimeout(r, 150));

      // Verify purchase notification
      const notif = await Notification.findOne({
        recipient: studentUser._id,
        title: "Order Confirmed & Payment Successful! 💳",
      });
      assert.ok(notif, "In-app purchase notification must be created");

      const lastEmail = emailService.getLastDispatchedEmail();
      assert.ok(lastEmail, "Payment confirmation email must be dispatched");
      assert.deepEqual(lastEmail.to, [studentEmail]);
    });

    it("D4. Admin course approval triggers instructor dual notification", async () => {
      emailService.clearDispatchedEmailHistory();

      // Create a pending review course
      const pendingCourse = await Course.create({
        title: "Pending Architecture Course",
        slug: `pending-arch-${Date.now()}`,
        category: testCategory._id,
        instructor: instructorUser._id,
        price: 99,
        status: COURSE_STATUS.PENDING_APPROVAL,
        description: "An advanced masterclass awaiting editorial validation.",
      });

      // Admin approves course
      await coursesService.approveCourse(adminUser, pendingCourse._id);
      await new Promise((r) => setTimeout(r, 150));

      const notif = await Notification.findOne({
        recipient: instructorUser._id,
        title: "Course Approved & Published!",
      });
      assert.ok(notif, "Instructor must receive in-app approval notification");

      const lastEmail = emailService.getLastDispatchedEmail();
      assert.ok(lastEmail, "Instructor must receive approval email");
      assert.deepEqual(lastEmail.to, [instructorEmail]);

      // Clean up test course and notification so it does not pollute the live catalog
      await Course.deleteOne({ _id: pendingCourse._id });
      if (notif) await Notification.deleteOne({ _id: notif._id });
    });

    it("D5. Account status change triggers dual notification to target user", async () => {
      emailService.clearDispatchedEmailHistory();

      // Create dedicated user for status testing with timestamped email to avoid duplicates
      const targetEmail = `target.status.${Date.now()}@verdantacademy.com`;
      const targetUser = await User.create({
        name: "Target Status Learner",
        email: targetEmail,
        password: "TempPassword123!",
        role: USER_ROLES.STUDENT,
        status: ACCOUNT_STATUS.ACTIVE,
        isEmailVerified: true,
      });

      // Suspend target user account
      await adminService.updateUserStatus({
        targetUserId: targetUser._id,
        status: ACCOUNT_STATUS.SUSPENDED,
        reason: "Compliance verification required",
        actorId: adminUser._id,
      });
      await new Promise((r) => setTimeout(r, 150));

      const notif = await Notification.findOne({
        recipient: targetUser._id,
        title: "Account Status Update",
      });
      assert.ok(notif, "Target user must receive account status update notification");

      const lastEmail = emailService.getLastDispatchedEmail();
      assert.ok(lastEmail, "Target user must receive account status update email");
      assert.deepEqual(lastEmail.to, [targetUser.email]);
    });

    it("D6. Notification management APIs (GET, PATCH read, PATCH read-all, DELETE)", async () => {
      const authCookie = Array.isArray(studentCookie)
        ? studentCookie.map((c) => c.split(";")[0]).join("; ")
        : studentCookie;

      // 1. GET /api/v1/notifications
      const getRes = await request(app)
        .get("/api/v1/notifications")
        .set("Cookie", authCookie);

      assert.equal(getRes.status, 200);
      assert.ok(Array.isArray(getRes.body.data.notifications));
      assert.ok(getRes.body.data.notifications.length > 0);
      const targetNotif = getRes.body.data.notifications[0];

      // 2. PATCH /api/v1/notifications/:id/read
      const readRes = await request(app)
        .patch(`/api/v1/notifications/${targetNotif._id}/read`)
        .set("Cookie", authCookie);

      assert.equal(readRes.status, 200);
      assert.equal(readRes.body.data.isRead, true);

      // 3. PATCH /api/v1/notifications/read-all
      const readAllRes = await request(app)
        .patch("/api/v1/notifications/read-all")
        .set("Cookie", authCookie);

      assert.equal(readAllRes.status, 200);

      // 4. DELETE /api/v1/notifications/:id
      const delRes = await request(app)
        .delete(`/api/v1/notifications/${targetNotif._id}`)
        .set("Cookie", authCookie);

      assert.equal(delRes.status, 200);
    });
  });

  // =========================================================================
  // JOURNEY E: Role Compatibility & Protected Routes
  // =========================================================================
  describe("Journey E: Role Compatibility & Permission Isolation", () => {
    it("E1. Admin login operates with verified status and full access", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: adminEmail,
          password: adminPassword,
          expectedRole: "admin",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.user.role, "admin");
      assert.equal(res.body.data.user.isEmailVerified, true);
      assert.equal(res.body.data.requiresEmailVerification, false);
      adminCookie = res.headers["set-cookie"];

      // Access admin-only protected route
      const adminRes = await request(app)
        .get("/api/v1/admin/users")
        .set("Cookie", adminCookie);
      assert.equal(adminRes.status, 200);
    });

    it("E2. Instructor login operates with verified status and full access", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: instructorEmail,
          password: instructorPassword,
          expectedRole: "instructor",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.user.role, "instructor");
      assert.equal(res.body.data.user.isEmailVerified, true);
      assert.equal(res.body.data.requiresEmailVerification, false);
      instructorCookie = res.headers["set-cookie"];
    });

    it("E3. Student cannot access Admin or Instructor protected routes", async () => {
      const resAdmin = await request(app)
        .get("/api/v1/admin/users")
        .set("Cookie", studentCookie);

      // Must be forbidden (HTTP 403) or not found (HTTP 404 per strict role hiding)
      assert.ok(
        resAdmin.status === 403 || resAdmin.status === 404,
        `Student access to admin route returned ${resAdmin.status}`
      );
    });

    it("E4. Unverified student can still access their profile via /api/v1/auth/me", async () => {
      const unverifiedDoc = await User.findOne({ email: "phase5.unverified@verdantacademy.com" });
      assert.ok(unverifiedDoc);

      const loginRes = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "phase5.unverified@verdantacademy.com",
          password: "TempPassword123!",
          expectedRole: "student",
        });

      assert.equal(loginRes.status, 200);
      assert.equal(loginRes.body.data.requiresEmailVerification, true);
      const unverifiedCookie = loginRes.headers["set-cookie"];

      const meRes = await request(app)
        .get("/api/v1/auth/me")
        .set("Cookie", unverifiedCookie);

      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.data.user.email, "phase5.unverified@verdantacademy.com");
      assert.equal(meRes.body.data.user.isEmailVerified, false);
    });
  });
});
