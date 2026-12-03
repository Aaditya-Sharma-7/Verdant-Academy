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
const Order = require("../src/models/Order.model");
const Payment = require("../src/models/Payment.model");
const Enrollment = require("../src/models/Enrollment.model");
const paymentsService = require("../src/modules/payments/payments.service");
const { hashPassword } = require("../src/utils/password");
const {
  USER_ROLES,
  ACCOUNT_STATUS,
  COURSE_STATUS,
  PAYMENT_STATUS,
  ORDER_STATUS,
} = require("../src/config/constants.config");

describe("Phase 8 - Orders & Payments Security Suite", () => {
  let adminCookie = "";
  let studentACookie = "";
  let studentBCookie = "";
  let instructorCookie = "";

  let adminId = null;
  let studentAId = null;
  let studentBId = null;
  let instructorId = null;
  let categoryId = null;
  let course1Id = null;
  let course2Id = null;
  let couponDoc = null;

  const adminEmail = "phase8.order.admin@example.com";
  const studentAEmail = "phase8.order.studentA@example.com";
  const studentBEmail = "phase8.order.studentB@example.com";
  const instructorEmail = "phase8.order.instructor@example.com";
  const defaultPassword = "Password123!";

  before(async () => {
    await connectDatabase();

    // Clean up previous test artifacts
    await User.deleteMany({
      email: { $in: [adminEmail, studentAEmail, studentBEmail, instructorEmail] },
    });
    await Category.deleteMany({ slug: "phase8-order-cat" });
    await Course.deleteMany({ slug: { $regex: /phase8-order/ } });
    await Coupon.deleteMany({ code: "P8ORDER10" });

    const hashedPassword = await hashPassword(defaultPassword);

    const admin = await User.create({
      name: "Phase8 Order Admin",
      email: adminEmail,
      password: hashedPassword,
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    adminId = admin._id;

    const studentA = await User.create({
      name: "Phase8 Student A",
      email: studentAEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentAId = studentA._id;

    const studentB = await User.create({
      name: "Phase8 Student B",
      email: studentBEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentBId = studentB._id;

    const instructor = await User.create({
      name: "Phase8 Instructor",
      email: instructorEmail,
      password: hashedPassword,
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    instructorId = instructor._id;

    // Login cookies
    const adminLogin = await request(app).post("/api/v1/auth/login").send({
      email: adminEmail,
      password: defaultPassword,
    });
    adminCookie = adminLogin.headers["set-cookie"][0];

    const studentALogin = await request(app).post("/api/v1/auth/login").send({
      email: studentAEmail,
      password: defaultPassword,
    });
    studentACookie = studentALogin.headers["set-cookie"][0];

    const studentBLogin = await request(app).post("/api/v1/auth/login").send({
      email: studentBEmail,
      password: defaultPassword,
    });
    studentBCookie = studentBLogin.headers["set-cookie"][0];

    const instLogin = await request(app).post("/api/v1/auth/login").send({
      email: instructorEmail,
      password: defaultPassword,
    });
    instructorCookie = instLogin.headers["set-cookie"][0];

    // Seed test category
    const cat = await Category.create({
      name: "Phase8 Order Category",
      slug: "phase8-order-cat",
    });
    categoryId = cat._id;

    // Seed test courses
    const c1 = await Course.create({
      title: "Phase8 Course 1000",
      slug: "phase8-order-course-1000",
      description: "Test course priced at 1000",
      category: categoryId,
      instructor: instructorId,
      price: 1000,
      status: COURSE_STATUS.PUBLISHED,
    });
    course1Id = c1._id;

    const c2 = await Course.create({
      title: "Phase8 Course 2000",
      slug: "phase8-order-course-2000",
      description: "Test course priced at 2000",
      category: categoryId,
      instructor: instructorId,
      price: 2000,
      status: COURSE_STATUS.PUBLISHED,
    });
    course2Id = c2._id;

    // Seed coupon: 10% discount
    couponDoc = await Coupon.create({
      code: "P8ORDER10",
      discountType: "percentage",
      discountValue: 10,
      description: "10% off",
      isActive: true,
    });
  });

  after(async () => {
    await User.deleteMany({
      email: { $in: [adminEmail, studentAEmail, studentBEmail, instructorEmail] },
    });
    await Category.deleteMany({ slug: "phase8-order-cat" });
    await Course.deleteMany({ slug: { $regex: /phase8-order/ } });
    await Coupon.deleteMany({ code: "P8ORDER10" });
    await Cart.deleteMany({ student: { $in: [studentAId, studentBId] } });
    await Order.deleteMany({ student: { $in: [studentAId, studentBId] } });
    await Payment.deleteMany({ student: { $in: [studentAId, studentBId] } });
    await Enrollment.deleteMany({ student: { $in: [studentAId, studentBId] } });
    await disconnectDatabase();
  });

  let createdOrderId = null;
  let createdPaymentTransactionId = null;
  let initiationDetails = null;

  describe("Checkout & Price Tampering Protection", () => {
    it("Ignores client-supplied prices and strictly calculates from database", async () => {
      // Attacker tries to inject price: 1, subtotal: 1, total: 1
      const res = await request(app)
        .post("/api/v1/orders/checkout")
        .set("Cookie", studentACookie)
        .send({
          courseIds: [course1Id.toString()],
          price: 1,
          subtotal: 1,
          total: 1,
          totalAmount: 1,
          couponCode: "P8ORDER10",
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.order.subtotal, 1000); // Server calculated: 1000
      assert.equal(res.body.data.order.discount, 100); // 10% of 1000 = 100
      assert.equal(res.body.data.order.totalAmount, 900); // 1000 - 100 = 900
      assert.equal(res.body.data.order.paymentStatus, PAYMENT_STATUS.PENDING);
      assert.equal(res.body.data.order.orderStatus, ORDER_STATUS.PROCESSING);

      createdOrderId = res.body.data.order._id;
      createdPaymentTransactionId = res.body.data.payment.transactionId;
      initiationDetails = res.body.data.checkoutDetails;

      assert.ok(initiationDetails.signature);
    });

    it("Rejects checkout if cart is empty and no courseIds provided", async () => {
      const res = await request(app)
        .post("/api/v1/orders/checkout")
        .set("Cookie", studentBCookie)
        .send({});

      assert.equal(res.status, 400);
      assert.match(res.body.message, /empty/i);
    });
  });

  describe("Order Access Isolation (IDOR Protection)", () => {
    it("Student A can view their own order", async () => {
      const res = await request(app)
        .get(`/api/v1/orders/${createdOrderId}`)
        .set("Cookie", studentACookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data._id, createdOrderId);
    });

    it("Student B cannot view Student A's order (Forbidden)", async () => {
      const res = await request(app)
        .get(`/api/v1/orders/${createdOrderId}`)
        .set("Cookie", studentBCookie);

      assert.equal(res.status, 403);
      assert.match(res.body.message, /permission/i);
    });

    it("Instructor cannot view student order (Forbidden)", async () => {
      const res = await request(app)
        .get(`/api/v1/orders/${createdOrderId}`)
        .set("Cookie", instructorCookie);

      assert.equal(res.status, 403);
    });

    it("Admin can view any order", async () => {
      const res = await request(app)
        .get(`/api/v1/orders/${createdOrderId}`)
        .set("Cookie", adminCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data._id, createdOrderId);
    });

    it("Student A can list their own orders", async () => {
      const res = await request(app)
        .get("/api/v1/orders/my-orders")
        .set("Cookie", studentACookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.orders.length, 1);
      assert.equal(res.body.data.orders[0]._id, createdOrderId);
    });

    it("Admin can list all orders across users", async () => {
      const res = await request(app)
        .get("/api/v1/orders")
        .set("Cookie", adminCookie);

      assert.equal(res.status, 200);
      assert.ok(res.body.data.orders.length >= 1);
    });
  });

  describe("Payment Verification & Enrollment Activation", () => {
    it("Rejects payment verification with invalid signature", async () => {
      const res = await request(app)
        .post("/api/v1/payments/verify")
        .set("Cookie", studentACookie)
        .send({
          transactionId: createdPaymentTransactionId,
          providerPaymentId: "fake_pay_123",
          signature: "invalidsignature000000000000000000000000000000000000000000000000",
        });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /signature/i);
    });

    it("Student B cannot verify payment for Student A's order", async () => {
      const res = await request(app)
        .post("/api/v1/payments/verify")
        .set("Cookie", studentBCookie)
        .send({
          transactionId: createdPaymentTransactionId,
          providerPaymentId: "pay_123",
          signature: initiationDetails.signature,
        });

      assert.equal(res.status, 403);
    });

    it("Successfully verifies payment with valid signature and activates enrollment", async () => {
      const res = await request(app)
        .post("/api/v1/payments/verify")
        .set("Cookie", studentACookie)
        .send({
          transactionId: createdPaymentTransactionId,
          providerPaymentId: "pay_confirmed_123",
          signature: initiationDetails.signature,
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.payment.status, PAYMENT_STATUS.PAID);
      assert.equal(res.body.data.order.paymentStatus, PAYMENT_STATUS.PAID);
      assert.equal(res.body.data.order.orderStatus, ORDER_STATUS.COMPLETED);

      // Verify Enrollment was actually created in DB
      const enrollment = await Enrollment.findOne({
        student: studentAId,
        course: course1Id,
        status: "active",
      });
      assert.ok(enrollment, "Student should have an active enrollment now");

      // Verify coupon timesUsed was incremented
      const updatedCoupon = await Coupon.findById(couponDoc._id);
      assert.equal(updatedCoupon.timesUsed, 1);
    });

    it("Duplicate verification is idempotent and does not create duplicate enrollment", async () => {
      const res = await request(app)
        .post("/api/v1/payments/verify")
        .set("Cookie", studentACookie)
        .send({
          transactionId: createdPaymentTransactionId,
          providerPaymentId: "pay_confirmed_123",
          signature: initiationDetails.signature,
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.alreadyProcessed, true);

      // Verify no duplicate enrollment created
      const enrollments = await Enrollment.find({
        student: studentAId,
        course: course1Id,
      });
      assert.equal(enrollments.length, 1);

      // Verify coupon not incremented again
      const couponCheck = await Coupon.findById(couponDoc._id);
      assert.equal(couponCheck.timesUsed, 1);
    });
  });

  describe("Provider Webhook Security & Idempotency", () => {
    let order2Id = null;
    let payment2TxnId = null;

    before(async () => {
      // Create second order for webhook testing with Student B
      const checkoutRes = await request(app)
        .post("/api/v1/orders/checkout")
        .set("Cookie", studentBCookie)
        .send({
          courseIds: [course2Id.toString()],
        });

      order2Id = checkoutRes.body.data.order._id;
      payment2TxnId = checkoutRes.body.data.payment.transactionId;
    });

    it("Rejects webhook with missing or invalid signature", async () => {
      const payload = {
        event: "payment.succeeded",
        data: {
          transactionId: payment2TxnId,
          amount: 2000,
        },
      };

      const res = await request(app)
        .post("/api/v1/payments/webhook")
        .set("x-payment-signature", "bad_signature")
        .send(payload);

      assert.equal(res.status, 400);
      assert.match(res.body.message, /signature/i);
    });

    it("Rejects webhook if payment amount does not match recorded order total (Tampering)", async () => {
      const payload = {
        event: "payment.succeeded",
        data: {
          transactionId: payment2TxnId,
          amount: 50, // Real order amount is 2000!
        },
      };
      const validSigForFakeAmount = paymentsService.generatePaymentSignature(payload);

      const res = await request(app)
        .post("/api/v1/payments/webhook")
        .set("x-payment-signature", validSigForFakeAmount)
        .send(payload);

      assert.equal(res.status, 400);
      assert.match(res.body.message, /amount mismatch/i);

      // Verify payment was marked as failed
      const paymentDoc = await Payment.findOne({ transactionId: payment2TxnId });
      assert.equal(paymentDoc.status, PAYMENT_STATUS.FAILED);

      // Student B should NOT be enrolled
      const enrollment = await Enrollment.findOne({
        student: studentBId,
        course: course2Id,
      });
      assert.equal(enrollment, null);
    });

    it("Processes successful webhook and activates enrollment", async () => {
      // Re-initiate checkout for Student B
      const checkoutRes = await request(app)
        .post("/api/v1/orders/checkout")
        .set("Cookie", studentBCookie)
        .send({
          courseIds: [course2Id.toString()],
        });

      const newTxnId = checkoutRes.body.data.payment.transactionId;
      const payload = {
        event: "payment.succeeded",
        idempotencyKey: `webhook-event-idemp-${newTxnId}`,
        data: {
          transactionId: newTxnId,
          amount: 2000,
          providerPaymentId: `wh_pay_${newTxnId}`,
        },
      };

      const validSig = paymentsService.generatePaymentSignature(payload);

      const res = await request(app)
        .post("/api/v1/payments/webhook")
        .set("x-payment-signature", validSig)
        .send(payload);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, "success");
      assert.equal(res.body.data.processed, true);

      // Student B should now have active enrollment
      const enrollment = await Enrollment.findOne({
        student: studentBId,
        course: course2Id,
        status: "active",
      });
      assert.ok(enrollment, "Student B should be enrolled");

      // Verify duplicate webhook is idempotent
      const dupRes = await request(app)
        .post("/api/v1/payments/webhook")
        .set("x-payment-signature", validSig)
        .send(payload);

      assert.equal(dupRes.status, 200);
      assert.equal(dupRes.body.data.processed, false);
      assert.match(dupRes.body.data.message, /Duplicate webhook/i);
    });
  });

  describe("Admin Refund Management", () => {
    it("Admin can refund a paid order and revoke course enrollment", async () => {
      const res = await request(app)
        .post(`/api/v1/orders/${createdOrderId}/refund`)
        .set("Cookie", adminCookie)
        .send({
          reason: "Customer requested refund within 7 days",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.order.paymentStatus, PAYMENT_STATUS.REFUNDED);
      assert.equal(res.body.data.order.orderStatus, ORDER_STATUS.REFUNDED);

      // Verify Enrollment was cancelled
      const enrollment = await Enrollment.findOne({
        student: studentAId,
        course: course1Id,
      });
      assert.equal(enrollment.status, "cancelled");
    });

    it("Non-admin cannot refund an order", async () => {
      const res = await request(app)
        .post(`/api/v1/orders/${createdOrderId}/refund`)
        .set("Cookie", studentACookie)
        .send({ reason: "Refund me" });

      assert.equal(res.status, 403);
    });
  });
});

