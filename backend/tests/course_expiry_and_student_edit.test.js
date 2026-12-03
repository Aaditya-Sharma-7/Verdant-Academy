const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const Enrollment = require("../src/models/Enrollment.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, COURSE_STATUS } = require("../src/config/constants.config");

describe("Course Schedule/Expiry & Admin Student Edit Integration Suite", () => {
  let adminCookie = null;
  let instructorCookie = null;
  let studentCookie = null;
  let studentUser = null;
  let testCategory = null;
  let createdCourseId = null;
  let createdCourseSlug = null;

  before(async () => {
    await seedAdmin();
    await connectDatabase();

    // Admin login
    const adminLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
        expectedRole: USER_ROLES.ADMIN,
      });
    assert.equal(adminLoginRes.status, 200);
    adminCookie = adminLoginRes.headers["set-cookie"][0];

    // Instructor setup
    const instEmail = "expiry.instructor@verdantacademy.com";
    await User.deleteOne({ email: instEmail });
    await User.create({
      name: "Expiry Instructor",
      email: instEmail,
      password: "InstructorPass!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
    });
    const instLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: instEmail,
        password: "InstructorPass!2026",
        expectedRole: USER_ROLES.INSTRUCTOR,
      });
    assert.equal(instLoginRes.status, 200);
    instructorCookie = instLoginRes.headers["set-cookie"][0];

    // Student setup
    const stuEmail = "expiry.student@verdantacademy.com";
    await User.deleteOne({ email: stuEmail });
    studentUser = await User.create({
      name: "Expiry Student",
      email: stuEmail,
      password: "StudentPass!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    });
    const stuLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: stuEmail,
        password: "StudentPass!2026",
        expectedRole: USER_ROLES.STUDENT,
      });
    assert.equal(stuLoginRes.status, 200);
    studentCookie = stuLoginRes.headers["set-cookie"][0];

    // Ensure category exists
    testCategory = await Category.findOne({ slug: "web-development" });
    if (!testCategory) {
      testCategory = await Category.create({
        name: "Web Development",
        slug: "web-development",
        description: "Web dev category",
      });
    }
  });

  after(async () => {
    if (createdCourseId) {
      await Enrollment.deleteMany({ course: createdCourseId });
      await Course.findByIdAndDelete(createdCourseId);
    }
    await User.deleteOne({ email: "expiry.instructor@verdantacademy.com" });
    await User.deleteOne({ email: "expiry.student@verdantacademy.com" });
    await disconnectDatabase();
  });

  it("1. Instructor uploads course, Admin approves with start & expiry dates", async () => {
    const createRes = await request(app)
      .post("/api/v1/courses")
      .set("Cookie", instructorCookie)
      .send({
        title: `Expiry Lifecycle Course ${Date.now()}`,
        subtitle: "Testing course starting and expiry dates",
        description: "Comprehensive lifecycle test for start date and automatic expiration.",
        category: testCategory._id,
        level: "beginner",
        price: 0,
        status: "Pending Approval",
      });

    assert.equal(createRes.status, 201);
    createdCourseId = createRes.body.data.id;
    createdCourseSlug = createRes.body.data.slug;

    const approveRes = await request(app)
      .patch(`/api/v1/courses/admin/${createdCourseId}/approve`)
      .set("Cookie", adminCookie)
      .send({
        startDate: "2026-12-01",
        expiresAt: "2027-12-01",
      });

    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.status, COURSE_STATUS.PUBLISHED);
    assert.ok(approveRes.body.data.startDate);
    assert.ok(approveRes.body.data.expiresAt);
  });

  it("2. Student enrolls and Student + Instructor + Admin see enrolled & expiry dates", async () => {
    const enrollRes = await request(app)
      .post(`/api/v1/enrollments/free/${createdCourseId}`)
      .set("Cookie", studentCookie);
    assert.equal(enrollRes.status, 201);

    // Student my-learning check
    const stuLearningRes = await request(app)
      .get("/api/v1/enrollments/my-learning")
      .set("Cookie", studentCookie);
    assert.equal(stuLearningRes.status, 200);
    const stuItem = stuLearningRes.body.data.enrollments.find(
      (e) => e.course?._id === createdCourseId
    );
    assert.ok(stuItem);
    assert.ok(stuItem.enrolledAt);
    assert.ok(stuItem.expiresAt);

    // Instructor enrolled students check
    const instStuRes = await request(app)
      .get("/api/v1/enrollments/instructor/students")
      .set("Cookie", instructorCookie);
    assert.equal(instStuRes.status, 200);
    const instItem = instStuRes.body.data.students.find(
      (s) => s.email === "expiry.student@verdantacademy.com"
    );
    assert.ok(instItem);
    assert.ok(instItem.enrollmentDate);
    assert.ok(instItem.expiresAt);
  });

  it("3. Admin edits student details via PATCH /api/v1/admin/users/:id", async () => {
    const patchRes = await request(app)
      .patch(`/api/v1/admin/users/${studentUser._id}`)
      .set("Cookie", adminCookie)
      .send({
        name: "Expiry Student Updated",
        phone: "9998887776",
        targetPreparation: "Cloud Architecture",
        location: "Delhi, India",
      });

    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.user.name, "Expiry Student Updated");
    assert.equal(patchRes.body.data.user.phone, "9998887776");
    assert.equal(patchRes.body.data.user.targetPreparation, "Cloud Architecture");
    assert.equal(patchRes.body.data.user.location, "Delhi, India");

    const getRes = await request(app)
      .get(`/api/v1/admin/users/${studentUser._id}`)
      .set("Cookie", adminCookie);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.user.name, "Expiry Student Updated");
    assert.ok(getRes.body.data.user.enrolledCourses.length >= 1);
    assert.ok(getRes.body.data.user.enrolledCourses[0].expiresAt);
  });

  it("4. When expiry date passes, course is automatically expired & removed from public catalog", async () => {
    const dateUpdateRes = await request(app)
      .patch(`/api/v1/courses/admin/${createdCourseId}/dates`)
      .set("Cookie", adminCookie)
      .send({
        startDate: "2024-01-01",
        expiresAt: "2025-01-01",
      });

    assert.equal(dateUpdateRes.status, 200);
    assert.equal(dateUpdateRes.body.data.status, COURSE_STATUS.EXPIRED);

    const publicListRes = await request(app).get("/api/v1/courses?limit=100");
    assert.equal(publicListRes.status, 200);
    const foundInPublic = publicListRes.body.data.find(
      (c) => c.id === createdCourseId
    );
    assert.equal(foundInPublic, undefined, "Expired course must be removed from public listing");

    const publicDetailRes = await request(app).get(`/api/v1/courses/${createdCourseSlug}`);
    assert.equal(publicDetailRes.status, 404, "Expired course detail must return 404 publicly");
  });
});
