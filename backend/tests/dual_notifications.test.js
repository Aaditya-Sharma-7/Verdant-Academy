const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Notification = require("../src/models/Notification.model");
const Session = require("../src/models/Session.model");
const notificationsService = require("../src/modules/notifications/notifications.service");
const emailService = require("../src/services/email.service");
const { USER_ROLES, ACCOUNT_STATUS } = require("../src/config/constants.config");

describe("Phase 3 - Dual Notification System (Email + In-App) Suite", () => {
  let testUser;
  let testUserToken;
  const testEmail = "phase3.notifications@verdantacademy.com";

  before(async () => {
    await connectDatabase();

    // Clean up any stale test user
    await User.deleteMany({ email: testEmail });
    await Notification.deleteMany({});

    testUser = await User.create({
      name: "Phase3 Learner",
      email: testEmail,
      password: "Password123!",
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    });

    // Create session for authenticated API calls
    const { generateOpaqueToken, hashToken } = require("../src/utils/token");
    const rawSessionToken = generateOpaqueToken();
    const sessionTokenHash = hashToken(rawSessionToken);

    await Session.create({
      userId: testUser._id,
      sessionTokenHash,
      isValid: true,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      userAgent: "TestAgent",
      ipAddress: "127.0.0.1",
    });

    testUserToken = rawSessionToken;
  });

  after(async () => {
    if (testUser) {
      await User.deleteMany({ email: testEmail });
      await Notification.deleteMany({ recipient: testUser._id });
      await Session.deleteMany({ userId: testUser._id });
    }
    await disconnectDatabase();
  });

  beforeEach(async () => {
    emailService.clearDispatchedEmailHistory();
    emailService._setResendClientForTesting(null);
  });

  it("1. In-app notification creation persists document to database", async () => {
    const notif = await notificationsService.sendNotification({
      recipient: testUser._id,
      title: "Welcome to Dual Notifications",
      message: "This is a test notification for in-app persistence.",
      type: "info",
      href: "/dashboard",
      sendEmail: false, // In-app only for this test
    });

    assert.ok(notif._id, "Notification should have a MongoDB _id");
    assert.equal(notif.recipient.toString(), testUser._id.toString());
    assert.equal(notif.title, "Welcome to Dual Notifications");
    assert.equal(notif.isRead, false);
    assert.equal(notif.type, "info");

    const foundInDb = await Notification.findById(notif._id);
    assert.ok(foundInDb, "Document must exist in database");
    assert.equal(foundInDb.title, "Welcome to Dual Notifications");
  });

  it("2. Dual dispatch sends both in-app notification and email in enabled mode", async () => {
    const notif = await notificationsService.sendNotification({
      recipient: testUser._id,
      title: "Course Milestone Achieved",
      message: "Congratulations on completing Module 1 of your course!",
      type: "Course Update",
      href: "/courses/milestone",
      sendEmail: true,
      actionText: "Resume Course",
    });

    assert.ok(notif._id);

    // Verify email was dispatched
    const lastEmail = emailService.getLastDispatchedEmail();
    assert.ok(lastEmail, "An email should have been dispatched");
    assert.deepEqual(lastEmail.to, [testEmail]);
    assert.ok(lastEmail.subject.includes("Course Milestone Achieved"));
    assert.ok(lastEmail.html.includes("Congratulations on completing Module 1"));
    assert.ok(lastEmail.html.includes("Resume Course"));
  });

  it("3. Email disabled mode skips email dispatch while creating in-app notification", async () => {
    const notif = await notificationsService.sendNotification({
      recipient: testUser._id,
      title: "Silent In-App Only Notification",
      message: "This notification should not generate an email.",
      type: "Reminder",
      sendEmail: false,
    });

    assert.ok(notif._id);
    const lastEmail = emailService.getLastDispatchedEmail();
    assert.equal(lastEmail, null, "No email should be dispatched when sendEmail is false");

    const inDb = await Notification.findById(notif._id);
    assert.ok(inDb, "In-app notification must still be saved to database");
  });

  it("4. Missing recipient email does not throw and preserves in-app notification", async () => {
    const randomObjectId = new mongoose.Types.ObjectId();

    // Call with random ID not in User collection
    const notif = await notificationsService.sendNotification({
      recipient: randomObjectId,
      title: "Unknown User Notification",
      message: "Testing dispatch to user with no resolved email.",
      type: "System",
      sendEmail: true,
    });

    assert.ok(notif._id);
    assert.equal(notif.recipient.toString(), randomObjectId.toString());
    const lastEmail = emailService.getLastDispatchedEmail();
    assert.equal(lastEmail, null, "Email should be skipped if recipient has no email");
  });

  it("5. In-app notification succeeds even when email delivery fails", async () => {
    // Inject a faulty mock Resend client that throws an error
    emailService._setResendClientForTesting({
      emails: {
        send: async () => {
          throw new Error("Simulated Resend API Network Error");
        },
      },
    });

    const notif = await notificationsService.sendNotification({
      recipient: testUser._id,
      title: "Fault Tolerant Notification",
      message: "In-app notification must succeed even if mail server fails.",
      type: "warning",
      sendEmail: true,
    });

    assert.ok(notif._id, "Notification must be returned despite email failure");
    const inDb = await Notification.findById(notif._id);
    assert.ok(inDb, "Notification must exist in database despite email failure");
    assert.equal(inDb.title, "Fault Tolerant Notification");
  });

  it("6. Duplicate prevention suppresses identical notifications within 15-second window", async () => {
    const title = "Duplicate Test Event";
    const message = "This exact message will be sent twice rapidly.";

    // First call
    const firstNotif = await notificationsService.sendNotification({
      recipient: testUser._id,
      title,
      message,
      type: "info",
      sendEmail: true,
    });

    assert.ok(firstNotif._id);
    const emailCountAfterFirst = emailService.getLastDispatchedEmail();
    assert.ok(emailCountAfterFirst, "First call sent an email");

    // Clear history to inspect second call
    emailService.clearDispatchedEmailHistory();

    // Second immediate call with identical recipient, title, message
    const secondNotif = await notificationsService.sendNotification({
      recipient: testUser._id,
      title,
      message,
      type: "info",
      sendEmail: true,
    });

    assert.equal(
      secondNotif._id.toString(),
      firstNotif._id.toString(),
      "Duplicate call should return the existing notification instance"
    );

    const emailAfterSecond = emailService.getLastDispatchedEmail();
    assert.equal(
      emailAfterSecond,
      null,
      "Second call should NOT dispatch a duplicate email"
    );

    // Verify only 1 document exists in the DB for this recipient and title
    const count = await Notification.countDocuments({
      recipient: testUser._id,
      title,
    });
    assert.equal(count, 1, "Only one notification document should exist in DB");
  });

  it("7. Existing API compatibility: GET /api/v1/notifications retrieves user notifications", async () => {
    const res = await request(app)
      .get("/api/v1/notifications")
      .set("Authorization", `Bearer ${testUserToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(Array.isArray(res.body.data.notifications));
    assert.ok(typeof res.body.data.unreadCount === "number");
    assert.ok(res.body.data.pagination);
    assert.ok(res.body.data.notifications.length > 0);
  });

  it("8. Existing API compatibility: PATCH /api/v1/notifications/:id/read marks notification as read", async () => {
    const notif = await Notification.findOne({ recipient: testUser._id, isRead: false });
    assert.ok(notif, "Should have at least one unread notification");

    const res = await request(app)
      .patch(`/api/v1/notifications/${notif._id}/read`)
      .set("Authorization", `Bearer ${testUserToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.isRead, true);
    assert.ok(res.body.data.readAt);

    const updated = await Notification.findById(notif._id);
    assert.equal(updated.isRead, true);
  });

  it("9. Existing API compatibility: PATCH /api/v1/notifications/read-all marks all as read", async () => {
    // Create an unread notification first
    await notificationsService.sendNotification({
      recipient: testUser._id,
      title: "Unread For Bulk Test",
      message: "Testing read-all functionality.",
      sendEmail: false,
    });

    const res = await request(app)
      .patch("/api/v1/notifications/read-all")
      .set("Authorization", `Bearer ${testUserToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const remainingUnread = await Notification.countDocuments({
      recipient: testUser._id,
      isRead: false,
    });
    assert.equal(remainingUnread, 0);
  });

  it("10. Existing API compatibility: DELETE /api/v1/notifications/:id removes notification", async () => {
    const notif = await Notification.findOne({ recipient: testUser._id });
    assert.ok(notif);

    const res = await request(app)
      .delete(`/api/v1/notifications/${notif._id}`)
      .set("Authorization", `Bearer ${testUserToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const check = await Notification.findById(notif._id);
    assert.equal(check, null);
  });

  it("11. Business event trigger: normalizeNotificationType handles case and invalid types safely", () => {
    assert.equal(notificationsService.normalizeNotificationType("system"), "System");
    assert.equal(notificationsService.normalizeNotificationType("purchase"), "Purchase");
    assert.equal(notificationsService.normalizeNotificationType("COURSE UPDATE"), "Course Update");
    assert.equal(notificationsService.normalizeNotificationType("warning"), "warning");
    assert.equal(notificationsService.normalizeNotificationType("invalid_random_type"), "info");
  });
});
