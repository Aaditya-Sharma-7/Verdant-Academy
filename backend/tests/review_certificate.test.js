const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const Lesson = require("../src/models/Lesson.model");
const Enrollment = require("../src/models/Enrollment.model");
const Progress = require("../src/models/Progress.model");
const Review = require("../src/models/Review.model");
const Certificate = require("../src/models/Certificate.model");
const { hashPassword } = require("../src/utils/password");
const {
  USER_ROLES,
  ACCOUNT_STATUS,
  COURSE_STATUS,
  LESSON_TYPE,
} = require("../src/config/constants.config");

describe("Phase 9 - Reviews & Certificates Suite", () => {
  let adminCookie = "";
  let studentACookie = "";
  let studentBCookie = "";
  let nonEnrolledCookie = "";

  let adminId = null;
  let studentAId = null;
  let studentBId = null;
  let nonEnrolledId = null;

  let categoryId = null;
  let courseId = null;
  let lessonId = null;
  let createdReviewId = null;
  let generatedCertNumber = null;
  let generatedCertId = null;

  const adminEmail = "phase9.rev.admin@example.com";
  const studentAEmail = "phase9.rev.studentA@example.com";
  const studentBEmail = "phase9.rev.studentB@example.com";
  const nonEnrolledEmail = "phase9.rev.nonenrolled@example.com";
  const defaultPassword = "Password123!";

  before(async () => {
    await connectDatabase();

    // Clean up previous test artifacts
    await User.deleteMany({
      email: {
        $in: [adminEmail, studentAEmail, studentBEmail, nonEnrolledEmail],
      },
    });
    await Category.deleteMany({ slug: "phase9-reviews-cat" });
    await Course.deleteMany({ slug: { $regex: /phase9-reviews/ } });

    const hashedPassword = await hashPassword(defaultPassword);

    const admin = await User.create({
      name: "Phase9 Admin",
      email: adminEmail,
      password: hashedPassword,
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    adminId = admin._id;

    const studentA = await User.create({
      name: "Alice Learner",
      email: studentAEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentAId = studentA._id;

    const studentB = await User.create({
      name: "Bob Student",
      email: studentBEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentBId = studentB._id;

    const nonEnrolled = await User.create({
      name: "Charlie NonEnrolled",
      email: nonEnrolledEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    nonEnrolledId = nonEnrolled._id;

    // Login
    const [admRes, sARes, sBRes, nonRes] = await Promise.all([
      request(app).post("/api/v1/auth/login").send({ email: adminEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: studentAEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: studentBEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: nonEnrolledEmail, password: defaultPassword }),
    ]);

    adminCookie = admRes.headers["set-cookie"][0];
    studentACookie = sARes.headers["set-cookie"][0];
    studentBCookie = sBRes.headers["set-cookie"][0];
    nonEnrolledCookie = nonRes.headers["set-cookie"][0];

    // Seed Category & Course
    const cat = await Category.create({
      name: "Phase 9 Reviews Category",
      slug: "phase9-reviews-cat",
    });
    categoryId = cat._id;

    const course = await Course.create({
      title: "Phase9 Full Stack Architecture",
      slug: "phase9-reviews-fullstack-course",
      description: "Master full stack architecture",
      category: categoryId,
      instructor: adminId,
      price: 0,
      status: COURSE_STATUS.PUBLISHED,
    });
    courseId = course._id;

    // Seed 1 lesson for course
    const les = await Lesson.create({
      course: courseId,
      title: "Comprehensive Architecture Overview",
      type: LESSON_TYPE.ARTICLE,
      articleContent: "Complete architecture overview content.",
      sectionTitle: "Module 1",
      sectionOrder: 1,
      order: 1,
      durationMinutes: 45,
    });
    lessonId = les._id;

    // Enroll Student A and Student B (Active)
    await Enrollment.create({
      student: studentAId,
      course: courseId,
      status: "active",
      enrolledAt: new Date(),
    });

    await Enrollment.create({
      student: studentBId,
      course: courseId,
      status: "active",
      enrolledAt: new Date(),
    });
  });

  after(async () => {
    await User.deleteMany({
      email: {
        $in: [adminEmail, studentAEmail, studentBEmail, nonEnrolledEmail],
      },
    });
    await Category.deleteMany({ slug: "phase9-reviews-cat" });
    await Course.deleteMany({ slug: { $regex: /phase9-reviews/ } });
    await Lesson.deleteMany({ course: courseId });
    await Enrollment.deleteMany({ course: courseId });
    await Progress.deleteMany({ course: courseId });
    await Review.deleteMany({ course: courseId });
    await Certificate.deleteMany({ course: courseId });
    await disconnectDatabase();
  });

  describe("Course Reviews & Moderation", () => {
    it("Non-enrolled student cannot leave a review (Rejected with HTTP 400)", async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/course/${courseId}`)
        .set("Cookie", nonEnrolledCookie)
        .send({
          rating: 5,
          comment: "I haven't enrolled but this course looks fantastic!",
        });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /must be actively enrolled/i);
    });

    it("Rejects review with invalid rating (e.g. 0 or 6 or float)", async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/course/${courseId}`)
        .set("Cookie", studentACookie)
        .send({
          rating: 6,
          comment: "Rating out of bounds",
        });

      assert.equal(res.status, 400);
      assert.ok(res.body.errors.some((e) => /between 1 and 5/i.test(e)));
    });

    it("Enrolled Student A posts a 5-star review -> recalculates course aggregate rating", async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/course/${courseId}`)
        .set("Cookie", studentACookie)
        .send({
          rating: 5,
          comment: "Exceptional course with clear real-world examples and modular code!",
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.data.rating, 5);
      assert.equal(res.body.data.status, "published");
      createdReviewId = res.body.data._id;

      // Verify course rating updated in Course model
      const course = await Course.findById(courseId);
      assert.equal(course.rating, 5);
      assert.equal(course.reviewCount, 1);
    });

    it("Prevents duplicate reviews by the same student for the same course", async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/course/${courseId}`)
        .set("Cookie", studentACookie)
        .send({
          rating: 4,
          comment: "Attempting a second review for the same course",
        });

      assert.equal(res.status, 409);
      assert.match(res.body.message, /already reviewed/i);
    });

    it("Enrolled Student B posts a 3-star review -> average updates to 4.0", async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/course/${courseId}`)
        .set("Cookie", studentBCookie)
        .send({
          rating: 3,
          comment: "Good course overall, could use more hands-on challenges.",
        });

      assert.equal(res.status, 201);

      // (5 + 3) / 2 = 4.0
      const course = await Course.findById(courseId);
      assert.equal(course.rating, 4.0);
      assert.equal(course.reviewCount, 2);
    });

    it("Student B cannot edit or delete Student A's review (Forbidden)", async () => {
      const res = await request(app)
        .put(`/api/v1/reviews/${createdReviewId}`)
        .set("Cookie", studentBCookie)
        .send({
          rating: 1,
          comment: "Maliciously attempting to modify Alice's review",
        });

      assert.equal(res.status, 403);
    });

    it("Student A can update their own review -> course average rating recalculates", async () => {
      const res = await request(app)
        .put(`/api/v1/reviews/${createdReviewId}`)
        .set("Cookie", studentACookie)
        .send({
          rating: 4,
          comment: "Updated to 4 stars after reflecting on the curriculum.",
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.rating, 4);

      // (4 + 3) / 2 = 3.5
      const course = await Course.findById(courseId);
      assert.equal(course.rating, 3.5);
    });

    it("Public endpoint retrieves published course reviews", async () => {
      const res = await request(app).get(`/api/v1/reviews/course/${courseId}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.reviews.length, 2);
      assert.ok(res.body.data.reviews[0].student.name);
    });

    it("Admin can moderate (hide) a review and course rating recalculates", async () => {
      const res = await request(app)
        .patch(`/api/v1/reviews/${createdReviewId}/moderate`)
        .set("Cookie", adminCookie)
        .send({ status: "hidden" });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, "hidden");

      // Only Student B's 3-star review is now published: average = 3.0, reviewCount = 1
      const course = await Course.findById(courseId);
      assert.equal(course.rating, 3.0);
      assert.equal(course.reviewCount, 1);

      // Unhide for cleanliness
      await request(app)
        .patch(`/api/v1/reviews/${createdReviewId}/moderate`)
        .set("Cookie", adminCookie)
        .send({ status: "published" });
    });
  });

  describe("Certificates of Completion & Public Verification", () => {
    it("Certificate generation is rejected if course is not 100% completed", async () => {
      // Student A has not completed lesson yet (0%)
      const res = await request(app)
        .post(`/api/v1/certificates/generate/${courseId}`)
        .set("Cookie", studentACookie);

      assert.equal(res.status, 400);
      assert.match(res.body.message, /100% completed/i);
    });

    it("Completing 100% of course lessons unlocks Certificate Generation", async () => {
      // Mark the 1 lesson completed for Student A
      await request(app)
        .post(`/api/v1/progress/lesson/${lessonId}`)
        .set("Cookie", studentACookie)
        .send({ completed: true });

      const res = await request(app)
        .post(`/api/v1/certificates/generate/${courseId}`)
        .set("Cookie", studentACookie);

      assert.equal(res.status, 201);
      assert.ok(res.body.data.certificateNumber.startsWith("CERT-"));
      assert.equal(res.body.data.studentName, "Alice Learner");
      assert.equal(res.body.data.courseTitle, "Phase9 Full Stack Architecture");
      assert.equal(res.body.data.status, "valid");

      generatedCertNumber = res.body.data.certificateNumber;
      generatedCertId = res.body.data._id;
    });

    it("Duplicate certificate generation is idempotent (returns existing certificate)", async () => {
      const res = await request(app)
        .post(`/api/v1/certificates/generate/${courseId}`)
        .set("Cookie", studentACookie);

      assert.equal(res.status, 201);
      assert.equal(res.body.data.certificateNumber, generatedCertNumber);
    });

    it("Student A can view their certificates list via /certificates/my-certificates", async () => {
      const res = await request(app)
        .get("/api/v1/certificates/my-certificates")
        .set("Cookie", studentACookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].certificateNumber, generatedCertNumber);
    });

    it("Student B cannot access Student A's certificate details (Forbidden)", async () => {
      const res = await request(app)
        .get(`/api/v1/certificates/${generatedCertId}`)
        .set("Cookie", studentBCookie);

      assert.equal(res.status, 403);
    });

    it("Student A can download their Certificate as a PDF stream", async () => {
      const res = await request(app)
        .get(`/api/v1/certificates/${generatedCertId}/pdf`)
        .set("Cookie", studentACookie);

      assert.equal(res.status, 200);
      assert.equal(res.headers["content-type"], "application/pdf");
      assert.ok(res.body.toString().startsWith("%PDF-1.4"));
    });

    it("Public endpoint verifies certificate and reveals only safe intended public data", async () => {
      const res = await request(app).get(
        `/api/v1/certificates/verify/${generatedCertNumber}`
      );

      assert.equal(res.status, 200);
      assert.equal(res.body.data.isVerified, true);
      assert.equal(res.body.data.certificateNumber, generatedCertNumber);
      assert.equal(res.body.data.studentName, "Alice Learner");
      assert.equal(res.body.data.courseTitle, "Phase9 Full Stack Architecture");
      assert.equal(res.body.data.status, "valid");

      // Verify NO sensitive user info leaked
      assert.equal(res.body.data.email, undefined);
      assert.equal(res.body.data.phone, undefined);
      assert.equal(res.body.data.password, undefined);
      assert.equal(res.body.data.studentId, undefined);
    });

    it("Public endpoint rejects verification of invalid or non-existent certificate", async () => {
      const res = await request(app).get(
        "/api/v1/certificates/verify/CERT-FAKE-999999"
      );

      assert.equal(res.status, 404);
      assert.match(res.body.message, /not found/i);
    });
  });
});
