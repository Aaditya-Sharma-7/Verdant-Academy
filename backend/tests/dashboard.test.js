const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const Enrollment = require("../src/models/Enrollment.model");
const Order = require("../src/models/Order.model");
const Payment = require("../src/models/Payment.model");
const Review = require("../src/models/Review.model");
const { hashPassword } = require("../src/utils/password");
const {
  USER_ROLES,
  ACCOUNT_STATUS,
  COURSE_STATUS,
  PAYMENT_STATUS,
  ORDER_STATUS,
} = require("../src/config/constants.config");

describe("Phase 10 - Role-Specific Dashboards Suite", () => {
  let adminCookie = "";
  let instructorACookie = "";
  let instructorBCookie = "";
  let studentCookie = "";

  let adminId = null;
  let instructorAId = null;
  let instructorBId = null;
  let studentId = null;

  let categoryId = null;
  let courseAId = null;
  let courseBId = null;

  const adminEmail = "phase10.dash.admin@example.com";
  const instructorAEmail = "phase10.dash.instA@example.com";
  const instructorBEmail = "phase10.dash.instB@example.com";
  const studentEmail = "phase10.dash.student@example.com";
  const defaultPassword = "Password123!";

  before(async () => {
    await connectDatabase();

    // Clean up previous test artifacts
    await User.deleteMany({
      email: {
        $in: [adminEmail, instructorAEmail, instructorBEmail, studentEmail],
      },
    });
    await Category.deleteMany({ slug: "phase10-dash-cat" });
    await Course.deleteMany({ slug: { $regex: /phase10-dash/ } });

    const hashedPassword = await hashPassword(defaultPassword);

    const admin = await User.create({
      name: "Phase10 Admin",
      email: adminEmail,
      password: hashedPassword,
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    adminId = admin._id;

    const instA = await User.create({
      name: "Phase10 Instructor A",
      email: instructorAEmail,
      password: hashedPassword,
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    instructorAId = instA._id;

    const instB = await User.create({
      name: "Phase10 Instructor B",
      email: instructorBEmail,
      password: hashedPassword,
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    instructorBId = instB._id;

    const student = await User.create({
      name: "Phase10 Student",
      email: studentEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentId = student._id;

    // Login cookies
    const [admRes, instARes, instBRes, stuRes] = await Promise.all([
      request(app).post("/api/v1/auth/login").send({ email: adminEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: instructorAEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: instructorBEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: studentEmail, password: defaultPassword }),
    ]);

    adminCookie = admRes.headers["set-cookie"][0];
    instructorACookie = instARes.headers["set-cookie"][0];
    instructorBCookie = instBRes.headers["set-cookie"][0];
    studentCookie = stuRes.headers["set-cookie"][0];

    // Seed Category
    const cat = await Category.create({
      name: "Phase 10 Dash Category",
      slug: "phase10-dash-cat",
    });
    categoryId = cat._id;

    // Seed Courses
    const cA = await Course.create({
      title: "Instructor A Advanced Course",
      slug: "phase10-dash-course-a",
      description: "Course owned by Instructor A",
      category: categoryId,
      instructor: instructorAId,
      price: 2500,
      status: COURSE_STATUS.PUBLISHED,
    });
    courseAId = cA._id;

    const cB = await Course.create({
      title: "Instructor B Fundamentals Course",
      slug: "phase10-dash-course-b",
      description: "Course owned by Instructor B",
      category: categoryId,
      instructor: instructorBId,
      price: 4000,
      status: COURSE_STATUS.PUBLISHED,
    });
    courseBId = cB._id;

    // Enroll student in Course A
    await Enrollment.create({
      student: studentId,
      course: courseAId,
      status: "active",
      enrolledAt: new Date(),
    });

    // Create a paid order for Course A
    await Order.create({
      orderNumber: `ORD-P10-${Date.now()}`,
      student: studentId,
      items: [
        {
          course: courseAId,
          courseTitle: cA.title,
          courseSlug: cA.slug,
          price: 2500,
          instructor: instructorAId,
        },
      ],
      subtotal: 2500,
      discount: 0,
      totalAmount: 2500,
      currency: "INR",
      paymentStatus: PAYMENT_STATUS.PAID,
      orderStatus: ORDER_STATUS.COMPLETED,
      paidAt: new Date(),
    });

    // Add Review for Course A
    await Review.create({
      course: courseAId,
      student: studentId,
      rating: 5,
      comment: "Superb course from Instructor A!",
      status: "published",
    });
  });

  after(async () => {
    await User.deleteMany({
      email: {
        $in: [adminEmail, instructorAEmail, instructorBEmail, studentEmail],
      },
    });
    await Category.deleteMany({ slug: "phase10-dash-cat" });
    await Course.deleteMany({ slug: { $regex: /phase10-dash/ } });
    await Enrollment.deleteMany({ student: studentId });
    await Order.deleteMany({ student: studentId });
    await Review.deleteMany({ student: studentId });
    await disconnectDatabase();
  });

  describe("Admin Dashboard Analytics", () => {
    it("Admin can fetch platform summary with database-derived metrics", async () => {
      const res = await request(app)
        .get("/api/v1/dashboard/admin")
        .set("Cookie", adminCookie);

      assert.equal(res.status, 200);
      assert.ok(res.body.data.stats);
      assert.ok(res.body.data.stats.totalRevenue >= 2500);
      assert.ok(res.body.data.stats.totalStudents >= 1);
      assert.ok(res.body.data.stats.totalInstructors >= 2);
      assert.ok(res.body.data.stats.totalCourses >= 2);
      assert.ok(Array.isArray(res.body.data.recentOrders));
    });

    it("Student cannot access Admin dashboard (HTTP 404 Not Found)", async () => {
      const res = await request(app)
        .get("/api/v1/dashboard/admin")
        .set("Cookie", studentCookie);

      assert.equal(res.status, 404);
    });

    it("Instructor cannot access Admin dashboard (HTTP 404 Not Found)", async () => {
      const res = await request(app)
        .get("/api/v1/dashboard/admin")
        .set("Cookie", instructorACookie);

      assert.equal(res.status, 404);
    });
  });

  describe("Instructor Dashboard Privacy Boundaries", () => {
    it("Instructor A sees only their own course revenue, enrollments, and reviews", async () => {
      const res = await request(app)
        .get("/api/v1/dashboard/instructor")
        .set("Cookie", instructorACookie);

      assert.equal(res.status, 200);
      const stats = res.body.data.stats;
      assert.equal(stats.totalCourses, 1);
      assert.equal(stats.totalStudents, 1);
      assert.equal(stats.totalEarnings, 2500); // 2500 from Course A
      assert.equal(stats.avgRating, 5);
      assert.equal(stats.totalReviews, 1);
      assert.equal(res.body.data.courses[0].title, "Instructor A Advanced Course");
    });

    it("Instructor B sees zero earnings and zero enrollments for their own courses", async () => {
      const res = await request(app)
        .get("/api/v1/dashboard/instructor")
        .set("Cookie", instructorBCookie);

      assert.equal(res.status, 200);
      const stats = res.body.data.stats;
      assert.equal(stats.totalCourses, 1);
      assert.equal(stats.totalStudents, 0); // No students enrolled in Course B yet
      assert.equal(stats.totalEarnings, 0); // Zero revenue
      assert.equal(res.body.data.courses[0].title, "Instructor B Fundamentals Course");
    });

    it("Student cannot access Instructor dashboard (HTTP 404 Not Found)", async () => {
      const res = await request(app)
        .get("/api/v1/dashboard/instructor")
        .set("Cookie", studentCookie);

      assert.equal(res.status, 404);
    });
  });

  describe("Student Dashboard", () => {
    it("Student can fetch personal summary including enrolled courses and recent orders", async () => {
      const res = await request(app)
        .get("/api/v1/dashboard/student")
        .set("Cookie", studentCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.stats.enrolledCount, 1);
      assert.equal(res.body.data.courses.length, 1);
      assert.equal(res.body.data.recentOrders.length, 1);
    });

    it("Unauthenticated request to dashboard endpoints is rejected (404 on admin/instructor, 401 on student)", async () => {
      const [resAdmin, resInst, resStu] = await Promise.all([
        request(app).get("/api/v1/dashboard/admin"),
        request(app).get("/api/v1/dashboard/instructor"),
        request(app).get("/api/v1/dashboard/student"),
      ]);

      assert.equal(resAdmin.status, 404);
      assert.equal(resInst.status, 404);
      assert.equal(resStu.status, 401);
    });
  });
});

