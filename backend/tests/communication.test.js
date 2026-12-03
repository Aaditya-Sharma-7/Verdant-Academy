const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Notification = require("../src/models/Notification.model");
const Announcement = require("../src/models/Announcement.model");
const Banner = require("../src/models/Banner.model");
const SupportTicket = require("../src/models/SupportTicket.model");
const { hashPassword } = require("../src/utils/password");
const {
  USER_ROLES,
  ACCOUNT_STATUS,
} = require("../src/config/constants.config");

describe("Phase 10 - Notifications, Announcements, Banners & Support Suite", () => {
  let adminCookie = "";
  let studentACookie = "";
  let studentBCookie = "";

  let adminId = null;
  let studentAId = null;
  let studentBId = null;

  let createdNotificationId = null;
  let createdAnnouncementId = null;
  let createdBannerId = null;
  let createdTicketId = null;

  const adminEmail = "phase10.comm.admin@example.com";
  const studentAEmail = "phase10.comm.studentA@example.com";
  const studentBEmail = "phase10.comm.studentB@example.com";
  const defaultPassword = "Password123!";

  before(async () => {
    await connectDatabase();

    // Clean up previous test artifacts
    await User.deleteMany({
      email: {
        $in: [adminEmail, studentAEmail, studentBEmail],
      },
    });

    const hashedPassword = await hashPassword(defaultPassword);

    const admin = await User.create({
      name: "Phase10 Admin",
      email: adminEmail,
      password: hashedPassword,
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    adminId = admin._id;

    const studentA = await User.create({
      name: "Phase10 Student A",
      email: studentAEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentAId = studentA._id;

    const studentB = await User.create({
      name: "Phase10 Student B",
      email: studentBEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentBId = studentB._id;

    // Login
    const [admRes, sARes, sBRes] = await Promise.all([
      request(app).post("/api/v1/auth/login").send({ email: adminEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: studentAEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: studentBEmail, password: defaultPassword }),
    ]);

    adminCookie = admRes.headers["set-cookie"][0];
    studentACookie = sARes.headers["set-cookie"][0];
    studentBCookie = sBRes.headers["set-cookie"][0];

    // Seed a notification for Student A
    const notif = await Notification.create({
      recipient: studentAId,
      title: "Welcome to Verdant Academy",
      message: "Start learning from curated curricula.",
      type: "Announcement",
      isRead: false,
    });
    createdNotificationId = notif._id;
  });

  after(async () => {
    await User.deleteMany({
      email: {
        $in: [adminEmail, studentAEmail, studentBEmail],
      },
    });
    await Notification.deleteMany({ recipient: { $in: [studentAId, studentBId] } });
    await Announcement.deleteMany({ title: { $regex: /Phase10/ } });
    await Banner.deleteMany({ title: { $regex: /Phase10/ } });
    await SupportTicket.deleteMany({ user: { $in: [studentAId, studentBId] } });
    await disconnectDatabase();
  });

  describe("Notifications & Ownership Rules", () => {
    it("Student A can fetch their notifications with unread count", async () => {
      const res = await request(app)
        .get("/api/v1/notifications")
        .set("Cookie", studentACookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.notifications.length, 1);
      assert.equal(res.body.data.unreadCount, 1);
    });

    it("Student B cannot mark Student A's notification as read (Forbidden)", async () => {
      const res = await request(app)
        .patch(`/api/v1/notifications/${createdNotificationId}/read`)
        .set("Cookie", studentBCookie);

      assert.equal(res.status, 403);
    });

    it("Student A can mark their notification as read", async () => {
      const res = await request(app)
        .patch(`/api/v1/notifications/${createdNotificationId}/read`)
        .set("Cookie", studentACookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.isRead, true);
    });

    it("Student A can mark all notifications as read", async () => {
      const res = await request(app)
        .patch("/api/v1/notifications/read-all")
        .set("Cookie", studentACookie);

      assert.equal(res.status, 200);
    });
  });

  describe("Announcements (Public & Admin Controls)", () => {
    it("Admin can create an announcement", async () => {
      const res = await request(app)
        .post("/api/v1/announcements")
        .set("Cookie", adminCookie)
        .send({
          title: "Phase10 Fall Refresh Announcement",
          description: "All courses have been updated with new 2026 modules.",
          targetAudience: "All Users",
          status: "Published",
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.title, "Phase10 Fall Refresh Announcement");
      createdAnnouncementId = res.body.data._id;
    });

    it("Non-admin cannot create announcements (Forbidden)", async () => {
      const res = await request(app)
        .post("/api/v1/announcements")
        .set("Cookie", studentACookie)
        .send({
          title: "Unauthorized Announcement",
          description: "Testing role block",
        });

      assert.equal(res.status, 403);
    });

    it("Public endpoint returns only published announcements", async () => {
      // Create a draft announcement
      await request(app)
        .post("/api/v1/announcements")
        .set("Cookie", adminCookie)
        .send({
          title: "Phase10 Draft Internal Note",
          description: "Draft content",
          status: "Draft",
        });

      const res = await request(app).get("/api/v1/announcements");

      assert.equal(res.status, 200);
      const titles = res.body.data.announcements.map((a) => a.title);
      assert.ok(titles.includes("Phase10 Fall Refresh Announcement"));
      assert.ok(!titles.includes("Phase10 Draft Internal Note"));
    });
  });

  describe("Banners (Public & Admin Controls)", () => {
    it("Admin can create a promotional banner", async () => {
      const res = await request(app)
        .post("/api/v1/banners")
        .set("Cookie", adminCookie)
        .send({
          title: "Phase10 Spring Learning Summit",
          description: "Get 20% off all technology masterclasses",
          buttonText: "Browse Courses",
          buttonLink: "/courses",
          status: "Active",
          priority: 5,
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.title, "Phase10 Spring Learning Summit");
      createdBannerId = res.body.data._id;
    });

    it("Public endpoint returns only active banners", async () => {
      // Create inactive banner
      await request(app)
        .post("/api/v1/banners")
        .set("Cookie", adminCookie)
        .send({
          title: "Phase10 Inactive Old Banner",
          status: "Inactive",
        });

      const res = await request(app).get("/api/v1/banners");

      assert.equal(res.status, 200);
      const titles = res.body.data.map((b) => b.title);
      assert.ok(titles.includes("Phase10 Spring Learning Summit"));
      assert.ok(!titles.includes("Phase10 Inactive Old Banner"));
    });

    it("Admin can toggle banner status between Active and Inactive", async () => {
      const res = await request(app)
        .patch(`/api/v1/banners/${createdBannerId}/status`)
        .set("Cookie", adminCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, "Inactive");
    });
  });

  describe("Support Tickets & Communication", () => {
    it("Student A can create a support ticket with initial message", async () => {
      const res = await request(app)
        .post("/api/v1/support/tickets")
        .set("Cookie", studentACookie)
        .send({
          subject: "Certificate name spelling inquiry",
          message: "Please verify my certificate legal name display.",
          priority: "Medium",
          category: "Account",
        });

      assert.equal(res.status, 201);
      assert.ok(res.body.data.ticketNumber.startsWith("TICK-"));
      assert.equal(res.body.data.subject, "Certificate name spelling inquiry");
      assert.equal(res.body.data.status, "Open");
      assert.equal(res.body.data.messages.length, 1);
      createdTicketId = res.body.data._id;
    });

    it("Student B cannot view Student A's ticket (Forbidden)", async () => {
      const res = await request(app)
        .get(`/api/v1/support/tickets/${createdTicketId}`)
        .set("Cookie", studentBCookie);

      assert.equal(res.status, 403);
    });

    it("Admin can view any support ticket", async () => {
      const res = await request(app)
        .get(`/api/v1/support/tickets/${createdTicketId}`)
        .set("Cookie", adminCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data._id, createdTicketId);
    });

    it("Admin can reply to the ticket and status updates to In Progress", async () => {
      const res = await request(app)
        .post(`/api/v1/support/tickets/${createdTicketId}/messages`)
        .set("Cookie", adminCookie)
        .send({
          text: "Hello! We have reviewed your account and updated the name.",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.messages.length, 2);
      assert.equal(res.body.data.status, "In Progress");
    });

    it("Admin can resolve/close the support ticket", async () => {
      const res = await request(app)
        .patch(`/api/v1/support/tickets/${createdTicketId}/status`)
        .set("Cookie", adminCookie)
        .send({ status: "Closed" });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, "Closed");
      assert.ok(res.body.data.resolvedAt);
    });
  });
});

