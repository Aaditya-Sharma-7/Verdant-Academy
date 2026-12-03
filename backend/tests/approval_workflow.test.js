const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, COURSE_STATUS } = require("../src/config/constants.config");

describe("Critical Workflow Test - Instructor Course Submission & Admin Approval", () => {
  let adminCookie = null;
  let instructorCookie = null;
  let instructorUser = null;
  let testCategory = null;
  let createdCourseId1 = null;
  let createdCourseId2 = null;

  before(async () => {
    await seedAdmin();
    await connectDatabase();

    // 1. Admin Login
    const adminLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
        expectedRole: USER_ROLES.ADMIN,
      });
    assert.equal(adminLoginRes.status, 200, "Admin login failed");
    adminCookie = adminLoginRes.headers["set-cookie"][0];

    // 2. Instructor User
    const instructorEmail = "workflow.instructor@verdantacademy.com";
    instructorUser = await User.findOne({ email: instructorEmail });
    if (!instructorUser) {
      instructorUser = await User.create({
        name: "Workflow Instructor",
        email: instructorEmail,
        password: "InstructorPass!2026",
        role: USER_ROLES.INSTRUCTOR,
        status: "active",
      });
    }

    const instLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: instructorEmail,
        password: "InstructorPass!2026",
        expectedRole: USER_ROLES.INSTRUCTOR,
      });
    assert.equal(instLoginRes.status, 200, "Instructor login failed");
    instructorCookie = instLoginRes.headers["set-cookie"][0];

    // 3. Ensure Category exists
    testCategory = await Category.findOne({ slug: "web-development" });
    if (!testCategory) {
      testCategory = await Category.create({
        name: "Web Development",
        slug: "web-development",
        description: "Web development category for testing.",
      });
    }
  });

  after(async () => {
    // Clean up ONLY the specific test courses created by this test
    if (createdCourseId1) {
      await Course.findByIdAndDelete(createdCourseId1);
    }
    if (createdCourseId2) {
      await Course.findByIdAndDelete(createdCourseId2);
    }
    await User.deleteOne({ email: "workflow.instructor@verdantacademy.com" });
    await disconnectDatabase();
  });

  it("1. Instructor creates a course and submits it for approval directly", async () => {
    const res = await request(app)
      .post("/api/v1/courses")
      .set("Cookie", instructorCookie)
      .send({
        title: `Next.js Fullstack Masterclass ${Date.now()}`,
        subtitle: "Complete production-ready Next.js architecture.",
        description: "Learn full-stack Next.js with Server Actions, Mongo, and Cloudinary.",
        category: testCategory.slug,
        level: "intermediate",
        language: "Hinglish",
        price: 99,
        thumbnail: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
        status: "Pending Approval",
        learningOutcomes: ["Master Server Components", "Deploy to Production"],
        requirements: ["Basic JavaScript knowledge"],
        curriculum: [
          {
            title: "Module 1: Foundations",
            lessons: [
              { title: "Introduction", duration: "10m", isFreePreview: true },
            ],
          },
        ],
      });

    assert.equal(res.status, 201, `Create course failed: ${JSON.stringify(res.body)}`);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, COURSE_STATUS.PENDING_APPROVAL);
    assert.ok(res.body.data.approvalMetadata.submittedAt);
    createdCourseId1 = res.body.data.id;

    // Verify in MongoDB directly
    const docInDb = await Course.findById(createdCourseId1);
    assert.ok(docInDb, "Course document missing from MongoDB");
    assert.equal(docInDb.status, COURSE_STATUS.PENDING_APPROVAL);
  });

  it("2. Instructor My Courses API returns the submitted course under Pending Approval", async () => {
    const res = await request(app)
      .get("/api/v1/courses/instructor/my-courses?status=pending_approval")
      .set("Cookie", instructorCookie);

    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.data));
    const found = res.body.data.find((c) => c.id === createdCourseId1);
    assert.ok(found, "Course not found in instructor's pending_approval list");
    assert.equal(found.status, COURSE_STATUS.PENDING_APPROVAL);
  });

  it("3. Admin All Courses API returns the submitted course in the approvals queue", async () => {
    const res = await request(app)
      .get("/api/v1/courses/admin/all?status=pending_approval")
      .set("Cookie", adminCookie);

    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.data));
    const found = res.body.data.find((c) => c.id === createdCourseId1);
    assert.ok(found, "Course not found in admin pending_approval approvals queue");
  });

  it("4. Admin approves the submitted course", async () => {
    const res = await request(app)
      .patch(`/api/v1/courses/admin/${createdCourseId1}/approve`)
      .set("Cookie", adminCookie);

    assert.equal(res.status, 200, `Approve course failed: ${JSON.stringify(res.body)}`);
    assert.equal(res.body.data.status, COURSE_STATUS.PUBLISHED);
    assert.ok(res.body.data.publishedAt);
    assert.ok(res.body.data.approvalMetadata.reviewedAt);

    // Verify in MongoDB
    const updated = await Course.findById(createdCourseId1);
    assert.equal(updated.status, COURSE_STATUS.PUBLISHED);
  });

  it("5. Approved course is no longer in Admin's pending queue, and is now Published in Instructor's list", async () => {
    // Admin queue check
    const adminRes = await request(app)
      .get("/api/v1/courses/admin/all?status=pending_approval")
      .set("Cookie", adminCookie);
    const inAdminPending = adminRes.body.data.some((c) => c.id === createdCourseId1);
    assert.equal(inAdminPending, false, "Approved course should not be in admin pending queue");

    // Instructor list check
    const instRes = await request(app)
      .get("/api/v1/courses/instructor/my-courses?status=published")
      .set("Cookie", instructorCookie);
    const inInstPublished = instRes.body.data.some((c) => c.id === createdCourseId1);
    assert.equal(inInstPublished, true, "Approved course should be in instructor published list");
  });

  it("6. Instructor creates a Draft course and submits it via the submit endpoint", async () => {
    // 1. Create as draft
    const createRes = await request(app)
      .post("/api/v1/courses")
      .set("Cookie", instructorCookie)
      .send({
        title: `Draft To Submit Course ${Date.now()}`,
        description: "This course is first created as draft, then submitted for approval.",
        category: testCategory.slug,
        level: "beginner",
        price: 49,
        status: "Draft",
      });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.status, COURSE_STATUS.DRAFT);
    createdCourseId2 = createRes.body.data.id;

    // 2. Submit for approval via submit endpoint
    const submitRes = await request(app)
      .patch(`/api/v1/courses/instructor/${createdCourseId2}/submit`)
      .set("Cookie", instructorCookie);

    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.body.data.status, COURSE_STATUS.PENDING_APPROVAL);

    // Verify in MongoDB
    const docInDb = await Course.findById(createdCourseId2);
    assert.equal(docInDb.status, COURSE_STATUS.PENDING_APPROVAL);
  });

  it("7. Admin rejects the course with mandatory rejection feedback", async () => {
    const res = await request(app)
      .patch(`/api/v1/courses/admin/${createdCourseId2}/reject`)
      .set("Cookie", adminCookie)
      .send({
        rejectionReason: "Audio quality needs noise cancellation, and prerequisites are unclear.",
        feedback: "Please re-record lesson 1 and specify prerequisites.",
      });

    assert.equal(res.status, 200, `Reject course failed: ${JSON.stringify(res.body)}`);
    assert.equal(res.body.data.status, COURSE_STATUS.REJECTED);
    assert.equal(
      res.body.data.approvalMetadata.rejectionReason,
      "Audio quality needs noise cancellation, and prerequisites are unclear."
    );

    // Verify in MongoDB
    const updated = await Course.findById(createdCourseId2);
    assert.equal(updated.status, COURSE_STATUS.REJECTED);
  });

  it("8. Rejected course appears under Rejected in Instructor's courses", async () => {
    const res = await request(app)
      .get("/api/v1/courses/instructor/my-courses?status=rejected")
      .set("Cookie", instructorCookie);

    assert.equal(res.status, 200);
    const found = res.body.data.find((c) => c.id === createdCourseId2);
    assert.ok(found, "Course should be in instructor's rejected list");
    assert.equal(found.status, COURSE_STATUS.REJECTED);
  });

  it("9. Admin receives an in-app notification with unread count for pending course submission", async () => {
    const res = await request(app)
      .get("/api/v1/notifications")
      .set("Cookie", adminCookie);

    assert.equal(res.status, 200);
    assert.ok(res.body.data.notifications.length > 0);
    assert.ok(res.body.data.unreadCount > 0);
    const notif = res.body.data.notifications.find((n) => n.title.includes("Pending Approval"));
    assert.ok(notif, "Admin should receive Pending Approval notification");
  });

  it("10. Instructor receives in-app notifications for course approval and rejection", async () => {
    const res = await request(app)
      .get("/api/v1/notifications")
      .set("Cookie", instructorCookie);

    assert.equal(res.status, 200);
    const notifs = res.body.data.notifications;
    const approvedNotif = notifs.find((n) => n.title.includes("Approved"));
    const rejectedNotif = notifs.find((n) => n.title.includes("Rejected") || n.title.includes("Revision"));
    assert.ok(approvedNotif, "Instructor should receive course approval notification");
    assert.ok(rejectedNotif, "Instructor should receive course rejection notification");
  });
});
