const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const Coupon = require("../src/models/Coupon.model");
const Cart = require("../src/models/Cart.model");
const Enrollment = require("../src/models/Enrollment.model");
const { hashPassword } = require("../src/utils/password");
const {
  USER_ROLES,
  ACCOUNT_STATUS,
  COURSE_STATUS,
} = require("../src/config/constants.config");

describe("Phase 8 - Cart & Coupons Suite", () => {
  let adminCookie = "";
  let studentCookie = "";
  let otherStudentCookie = "";

  let adminId = null;
  let studentId = null;
  let otherStudentId = null;
  let categoryId = null;
  let publishedCourseId = null;
  let draftCourseId = null;
  let enrolledCourseId = null;

  const adminEmail = "phase8.cart.admin@example.com";
  const studentEmail = "phase8.cart.student@example.com";
  const otherStudentEmail = "phase8.cart.student2@example.com";
  const defaultPassword = "Password123!";

  before(async () => {
    await connectDatabase();

    // Clean up previous test artifacts
    await User.deleteMany({
      email: { $in: [adminEmail, studentEmail, otherStudentEmail] },
    });
    await Category.deleteMany({ slug: "phase8-cart-category" });
    await Course.deleteMany({ slug: { $regex: /phase8-cart/ } });
    await Coupon.deleteMany({ code: { $in: ["P8TEST20", "P8MIN500", "P8EXPIRED", "P8INACTIVE"] } });

    const hashedPassword = await hashPassword(defaultPassword);

    const admin = await User.create({
      name: "Phase8 Admin",
      email: adminEmail,
      password: hashedPassword,
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    adminId = admin._id;

    const student = await User.create({
      name: "Phase8 Student",
      email: studentEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentId = student._id;

    const otherStudent = await User.create({
      name: "Phase8 Other Student",
      email: otherStudentEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    otherStudentId = otherStudent._id;

    // Log in users to get session cookies
    const adminLoginRes = await request(app).post("/api/v1/auth/login").send({
      email: adminEmail,
      password: defaultPassword,
    });
    adminCookie = adminLoginRes.headers["set-cookie"][0];

    const studentLoginRes = await request(app).post("/api/v1/auth/login").send({
      email: studentEmail,
      password: defaultPassword,
    });
    studentCookie = studentLoginRes.headers["set-cookie"][0];

    const otherStudentLoginRes = await request(app).post("/api/v1/auth/login").send({
      email: otherStudentEmail,
      password: defaultPassword,
    });
    otherStudentCookie = otherStudentLoginRes.headers["set-cookie"][0];

    // Seed test category
    const category = await Category.create({
      name: "Phase 8 Cart Category",
      slug: "phase8-cart-category",
      description: "Category for cart testing",
    });
    categoryId = category._id;

    // Seed courses
    const coursePub = await Course.create({
      title: "Phase8 Published Course",
      slug: "phase8-cart-published-course",
      description: "A published course for testing commerce",
      category: categoryId,
      instructor: adminId,
      price: 1000,
      status: COURSE_STATUS.PUBLISHED,
    });
    publishedCourseId = coursePub._id;

    const courseDraft = await Course.create({
      title: "Phase8 Draft Course",
      slug: "phase8-cart-draft-course",
      description: "A draft course that should not be purchasable",
      category: categoryId,
      instructor: adminId,
      price: 2000,
      status: COURSE_STATUS.DRAFT,
    });
    draftCourseId = courseDraft._id;

    const courseEnrolled = await Course.create({
      title: "Phase8 Already Enrolled Course",
      slug: "phase8-cart-enrolled-course",
      description: "A course student already has",
      category: categoryId,
      instructor: adminId,
      price: 1500,
      status: COURSE_STATUS.PUBLISHED,
    });
    enrolledCourseId = courseEnrolled._id;

    // Create active enrollment for student
    await Enrollment.create({
      student: studentId,
      course: enrolledCourseId,
      status: "active",
    });
  });

  after(async () => {
    await User.deleteMany({
      email: { $in: [adminEmail, studentEmail, otherStudentEmail] },
    });
    await Category.deleteMany({ slug: "phase8-cart-category" });
    await Course.deleteMany({ slug: { $regex: /phase8-cart/ } });
    await Coupon.deleteMany({ code: { $in: ["P8TEST20", "P8MIN500", "P8EXPIRED", "P8INACTIVE"] } });
    await Cart.deleteMany({ student: { $in: [studentId, otherStudentId] } });
    await Enrollment.deleteMany({ student: { $in: [studentId, otherStudentId] } });
    await disconnectDatabase();
  });

  describe("Coupon Management & Validation", () => {
    it("Admin can create a percentage coupon", async () => {
      const res = await request(app)
        .post("/api/v1/coupons")
        .set("Cookie", adminCookie)
        .send({
          code: "P8TEST20",
          discountType: "percentage",
          discountValue: 20,
          description: "20% off all courses",
          isActive: true,
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.code, "P8TEST20");
      assert.equal(res.body.data.discountValue, 20);
    });

    it("Non-admin cannot create a coupon", async () => {
      const res = await request(app)
        .post("/api/v1/coupons")
        .set("Cookie", studentCookie)
        .send({
          code: "HACK50",
          discountValue: 50,
        });

      assert.equal(res.status, 403);
    });

    it("Rejects coupon with invalid percentage (> 100)", async () => {
      const res = await request(app)
        .post("/api/v1/coupons")
        .set("Cookie", adminCookie)
        .send({
          code: "INVALID150",
          discountType: "percentage",
          discountValue: 150,
        });

      assert.equal(res.status, 400);
    });

    it("Public coupon validation calculates correct discount", async () => {
      const res = await request(app)
        .get("/api/v1/coupons/validate")
        .query({ code: "P8TEST20", amount: 1000 });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.isValid, true);
      assert.equal(res.body.data.discountAmount, 200);
    });

    it("Admin creates a coupon with minimum cart amount and expired coupon", async () => {
      // Min 500 coupon
      await request(app)
        .post("/api/v1/coupons")
        .set("Cookie", adminCookie)
        .send({
          code: "P8MIN500",
          discountType: "fixed",
          discountValue: 100,
          minCartAmount: 500,
        });

      // Expired coupon
      await request(app)
        .post("/api/v1/coupons")
        .set("Cookie", adminCookie)
        .send({
          code: "P8EXPIRED",
          discountType: "percentage",
          discountValue: 10,
          validUntil: new Date(Date.now() - 24 * 60 * 60 * 1000), // yesterday
        });

      // Inactive coupon
      await request(app)
        .post("/api/v1/coupons")
        .set("Cookie", adminCookie)
        .send({
          code: "P8INACTIVE",
          discountType: "percentage",
          discountValue: 15,
          isActive: false,
        });
    });

    it("Rejects expired coupon on validation", async () => {
      const res = await request(app)
        .get("/api/v1/coupons/validate")
        .query({ code: "P8EXPIRED", amount: 1000 });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /expired/i);
    });

    it("Rejects inactive coupon on validation", async () => {
      const res = await request(app)
        .get("/api/v1/coupons/validate")
        .query({ code: "P8INACTIVE", amount: 1000 });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /inactive|disabled/i);
    });

    it("Rejects coupon when cart amount is below minCartAmount", async () => {
      const res = await request(app)
        .get("/api/v1/coupons/validate")
        .query({ code: "P8MIN500", amount: 200 });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /Minimum cart amount/i);
    });
  });

  describe("Cart Operations & Server-Side Price Authority", () => {
    it("Student initially gets an empty cart", async () => {
      const res = await request(app)
        .get("/api/v1/cart")
        .set("Cookie", studentCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.itemCount, 0);
      assert.equal(res.body.data.subtotal, 0);
      assert.equal(res.body.data.totalAmount, 0);
    });

    it("Student adds published course to cart and price is recalculated from DB", async () => {
      const res = await request(app)
        .post("/api/v1/cart/items")
        .set("Cookie", studentCookie)
        .send({ courseId: publishedCourseId.toString() });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.itemCount, 1);
      assert.equal(res.body.data.subtotal, 1000); // 1000 from database
      assert.equal(res.body.data.totalAmount, 1000);
    });

    it("Rejects adding draft / unpublished course to cart", async () => {
      const res = await request(app)
        .post("/api/v1/cart/items")
        .set("Cookie", studentCookie)
        .send({ courseId: draftCourseId.toString() });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /Only published courses/i);
    });

    it("Rejects adding duplicate course to cart", async () => {
      const res = await request(app)
        .post("/api/v1/cart/items")
        .set("Cookie", studentCookie)
        .send({ courseId: publishedCourseId.toString() });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /already in your cart/i);
    });

    it("Rejects adding course student is already actively enrolled in", async () => {
      const res = await request(app)
        .post("/api/v1/cart/items")
        .set("Cookie", studentCookie)
        .send({ courseId: enrolledCourseId.toString() });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /already actively enrolled/i);
    });

    it("Student applies valid coupon to cart", async () => {
      const res = await request(app)
        .post("/api/v1/cart/coupon")
        .set("Cookie", studentCookie)
        .send({ code: "P8TEST20" });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.subtotal, 1000);
      assert.equal(res.body.data.discount, 200); // 20% of 1000
      assert.equal(res.body.data.totalAmount, 800);
      assert.equal(res.body.data.coupon.isValid, true);
    });

    it("Student removes coupon from cart", async () => {
      const res = await request(app)
        .delete("/api/v1/cart/coupon")
        .set("Cookie", studentCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.discount, 0);
      assert.equal(res.body.data.totalAmount, 1000);
      assert.equal(res.body.data.appliedCouponCode, null);
    });

    it("Student removes item from cart", async () => {
      const res = await request(app)
        .delete(`/api/v1/cart/items/${publishedCourseId}`)
        .set("Cookie", studentCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.itemCount, 0);
      assert.equal(res.body.data.subtotal, 0);
    });

    it("Student can clear cart", async () => {
      // Add item again
      await request(app)
        .post("/api/v1/cart/items")
        .set("Cookie", studentCookie)
        .send({ courseId: publishedCourseId.toString() });

      const clearRes = await request(app)
        .delete("/api/v1/cart")
        .set("Cookie", studentCookie);

      assert.equal(clearRes.status, 200);
      assert.equal(clearRes.body.data.itemCount, 0);
    });
  });
});

