const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const EmailVerification = require("../src/models/EmailVerification.model");
const PasswordReset = require("../src/models/PasswordReset.model");
const emailService = require("../src/services/email.service");
const { hashToken } = require("../src/utils/token");
const { USER_ROLES, ACCOUNT_STATUS } = require("../src/config/constants.config");

describe("Phase 2 - Backend Email Verification & Password Reset Email Dispatch Suite", () => {
  const testStudentEmail = "phase2.student@verdantacademy.com";
  const testPassword = "SecurePassword!2026";
  const testAdminEmail = "phase2.admin@verdantacademy.com";
  const testInstructorEmail = "phase2.instructor@verdantacademy.com";

  before(async () => {
    await connectDatabase();
  });

  after(async () => {
    // Clean up test data
    await User.deleteMany({
      email: { $in: [testStudentEmail, testAdminEmail, testInstructorEmail, "another.student@verdantacademy.com"] },
    });
    await EmailVerification.deleteMany({});
    await PasswordReset.deleteMany({});
    await disconnectDatabase();
  });

  beforeEach(async () => {
    emailService.clearDispatchedEmailHistory();
    emailService._setResendClientForTesting(null);
  });

  it("1. Student registration creates account with isEmailVerified=false and dispatches verification email", async () => {
    await User.deleteOne({ email: testStudentEmail });
    await EmailVerification.deleteMany({});

    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Phase2 Student",
        email: testStudentEmail,
        password: testPassword,
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, "student");
    assert.equal(res.body.data.user.isEmailVerified, false);

    // Verify database record
    const user = await User.findOne({ email: testStudentEmail });
    assert.ok(user);
    assert.equal(user.isEmailVerified, false);
    assert.equal(user.emailVerifiedAt, null);

    // Verify EmailVerification record in DB
    const verificationRecord = await EmailVerification.findOne({ userId: user._id, isUsed: false });
    assert.ok(verificationRecord);
    assert.equal(verificationRecord.isUsed, false);
    assert.ok(verificationRecord.expiresAt > new Date());

    // Verify verification email was dispatched via emailService
    const lastEmail = emailService.getLastDispatchedEmail();
    assert.ok(lastEmail, "Email must have been dispatched on registration");
    assert.deepEqual(lastEmail.to, [testStudentEmail]);
    assert.ok(lastEmail.subject.includes("Verify your email"));
    assert.ok(lastEmail.html.includes("verify-email?token="));
    assert.ok(lastEmail.text.includes("verify-email?token="));
  });

  it("2. Login for unverified student succeeds with session and returns requiresEmailVerification=true", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testStudentEmail,
        password: testPassword,
        expectedRole: "student",
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.isEmailVerified, false);
    assert.equal(res.body.data.requiresEmailVerification, true);
    assert.ok(res.headers["set-cookie"]);
  });

  it("3. Verification API rejects invalid token or missing token with HTTP 400", async () => {
    const emptyRes = await request(app)
      .post("/api/v1/auth/verify-email")
      .send({ token: "" });

    assert.equal(emptyRes.status, 400);
    assert.equal(emptyRes.body.success, false);

    const nonExistentRes = await request(app)
      .post("/api/v1/auth/verify-email")
      .send({ token: "nonexistent_token_12345678" });

    assert.equal(nonExistentRes.status, 400);
    assert.equal(nonExistentRes.body.success, false);
    assert.ok(nonExistentRes.body.message.includes("Invalid or expired"));
  });

  it("4. Verification API successfully verifies student account with valid token", async () => {
    const user = await User.findOne({ email: testStudentEmail });
    assert.ok(user);

    // Generate a fresh test verification token in DB
    const rawToken = "valid_test_verify_token_999888777";
    const hashed = hashToken(rawToken);

    await EmailVerification.create({
      userId: user._id,
      tokenHash: hashed,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
      isUsed: false,
    });

    const verifyRes = await request(app)
      .post("/api/v1/auth/verify-email")
      .send({ token: rawToken });

    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.success, true);
    assert.ok(verifyRes.body.message.includes("verified successfully"));
    assert.equal(verifyRes.body.data.user.isEmailVerified, true);

    // Verify DB update
    const updatedUser = await User.findById(user._id);
    assert.equal(updatedUser.isEmailVerified, true);
    assert.ok(updatedUser.emailVerifiedAt instanceof Date);

    // Verify token record marked as used
    const updatedRecord = await EmailVerification.findOne({ tokenHash: hashed });
    assert.equal(updatedRecord.isUsed, true);
  });

  it("5. Verification API rejects already-used tokens with HTTP 400", async () => {
    const rawToken = "already_used_token_111222333";
    const user = await User.findOne({ email: testStudentEmail });

    await EmailVerification.create({
      userId: user._id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      isUsed: true, // Already consumed
    });

    const res = await request(app)
      .post("/api/v1/auth/verify-email")
      .send({ token: rawToken });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes("already been used"));
  });

  it("6. Verification API rejects expired tokens with HTTP 400", async () => {
    const rawToken = "expired_token_444555666";
    const user = await User.findOne({ email: testStudentEmail });

    await EmailVerification.create({
      userId: user._id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() - 5000), // Expired 5 seconds ago
      isUsed: false,
    });

    const res = await request(app)
      .post("/api/v1/auth/verify-email")
      .send({ token: rawToken });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes("expired"));
  });

  it("7. Resend verification dispatches new email for unverified user and invalidates previous tokens", async () => {
    const anotherStudentEmail = "another.student@verdantacademy.com";
    await User.deleteOne({ email: anotherStudentEmail });
    await EmailVerification.deleteMany({});

    // Register user
    const regRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Another Student",
        email: anotherStudentEmail,
        password: testPassword,
      });
    assert.equal(regRes.status, 201);

    emailService.clearDispatchedEmailHistory();

    // Request resend
    const resendRes = await request(app)
      .post("/api/v1/auth/resend-verification")
      .send({ email: anotherStudentEmail });

    assert.equal(resendRes.status, 200);
    assert.equal(resendRes.body.success, true);
    assert.ok(resendRes.body.message.includes("verification link has been sent"));

    // Verify email was dispatched
    const lastEmail = emailService.getLastDispatchedEmail();
    assert.ok(lastEmail);
    assert.deepEqual(lastEmail.to, [anotherStudentEmail]);
    assert.ok(lastEmail.subject.includes("Verify your email"));

    // Verify only 1 active (unused) token exists in DB
    const student = await User.findOne({ email: anotherStudentEmail });
    const unusedCount = await EmailVerification.countDocuments({ userId: student._id, isUsed: false });
    assert.equal(unusedCount, 1, "Only the newest token should remain active and unused");

    await User.deleteOne({ email: anotherStudentEmail });
  });

  it("8. Resend verification prevents email enumeration and handles non-existent or verified emails gracefully", async () => {
    emailService.clearDispatchedEmailHistory();

    // Case A: Non-existent email
    const nonExistentRes = await request(app)
      .post("/api/v1/auth/resend-verification")
      .send({ email: "doesnotexist999@verdantacademy.com" });

    assert.equal(nonExistentRes.status, 200);
    assert.equal(nonExistentRes.body.success, true);
    assert.ok(nonExistentRes.body.message.includes("verification link has been sent"));
    assert.equal(emailService.getLastDispatchedEmail(), null, "No email sent for non-existent account");

    // Case B: Already verified email (testStudentEmail was verified in test 4)
    const verifiedRes = await request(app)
      .post("/api/v1/auth/resend-verification")
      .send({ email: testStudentEmail });

    assert.equal(verifiedRes.status, 200);
    assert.equal(verifiedRes.body.success, true);
    assert.ok(verifiedRes.body.message.includes("verification link has been sent"));
    assert.equal(emailService.getLastDispatchedEmail(), null, "No duplicate email sent to already verified account");
  });

  it("9. forgotPassword dispatches password reset email with valid resetUrl containing token", async () => {
    emailService.clearDispatchedEmailHistory();

    const forgotRes = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({ email: testStudentEmail });

    assert.equal(forgotRes.status, 200);
    assert.equal(forgotRes.body.success, true);
    assert.ok(forgotRes.body.message.includes("instructions have been sent"));

    // Verify email service received the password reset email
    const lastEmail = emailService.getLastDispatchedEmail();
    assert.ok(lastEmail, "Reset email must be dispatched");
    assert.deepEqual(lastEmail.to, [testStudentEmail]);
    assert.ok(lastEmail.subject.includes("Reset your password"));
    assert.ok(lastEmail.html.includes("reset-password?token="));
    assert.ok(lastEmail.text.includes("reset-password?token="));

    // Verify raw token is NEVER leaked in the API response
    assert.equal(forgotRes.body.token, undefined);
    assert.equal(forgotRes.body.resetToken, undefined);
    if (forgotRes.body.data) {
      assert.equal(forgotRes.body.data.token, undefined);
      assert.equal(forgotRes.body.data.resetToken, undefined);
    }
  });

  it("10. Admin and Instructor accounts are created as verified and login without requiring email verification", async () => {
    await User.deleteMany({ email: { $in: [testAdminEmail, testInstructorEmail] } });

    // Seed admin
    const admin = await User.create({
      name: "Phase2 Admin",
      email: testAdminEmail,
      password: testPassword,
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    assert.equal(admin.isEmailVerified, true, "Admin accounts must default to verified");
    assert.ok(admin.emailVerifiedAt instanceof Date);

    // Instructor
    const instructor = await User.create({
      name: "Phase2 Instructor",
      email: testInstructorEmail,
      password: testPassword,
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    assert.equal(instructor.isEmailVerified, true, "Instructor accounts must default to verified");
    assert.ok(instructor.emailVerifiedAt instanceof Date);

    // Login Admin
    const adminLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testAdminEmail,
        password: testPassword,
        expectedRole: "admin",
      });
    assert.equal(adminLoginRes.status, 200);
    assert.equal(adminLoginRes.body.data.user.isEmailVerified, true);
    assert.equal(adminLoginRes.body.data.requiresEmailVerification, false);

    // Login Instructor
    const instructorLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: testInstructorEmail,
        password: testPassword,
        expectedRole: "instructor",
      });
    assert.equal(instructorLoginRes.status, 200);
    assert.equal(instructorLoginRes.body.data.user.isEmailVerified, true);
    assert.equal(instructorLoginRes.body.data.requiresEmailVerification, false);
  });
});
