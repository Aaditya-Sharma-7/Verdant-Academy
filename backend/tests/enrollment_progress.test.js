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
const { hashPassword } = require("../src/utils/password");
const {
  USER_ROLES,
  ACCOUNT_STATUS,
  COURSE_STATUS,
  LESSON_TYPE,
  VIDEO_PROVIDER,
} = require("../src/config/constants.config");

describe("Phase 9 - Enrollment & Progress Tracking Suite", () => {
  let adminCookie = "";
  let instructorCookie = "";
  let otherInstructorCookie = "";
  let studentCookie = "";
  let nonEnrolledStudentCookie = "";

  let adminId = null;
  let instructorId = null;
  let otherInstructorId = null;
  let studentId = null;
  let nonEnrolledStudentId = null;

  let categoryId = null;
  let freeCourseId = null;
  let paidCourseId = null;
  let lesson1Id = null;
  let lesson2Id = null;

  const adminEmail = "phase9.admin@example.com";
  const instructorEmail = "phase9.instructor@example.com";
  const otherInstructorEmail = "phase9.otherinstructor@example.com";
  const studentEmail = "phase9.student@example.com";
  const nonEnrolledStudentEmail = "phase9.nonenrolled@example.com";
  const defaultPassword = "Password123!";

  before(async () => {
    await connectDatabase();

    // Clean up previous test artifacts
    await User.deleteMany({
      email: {
        $in: [
          adminEmail,
          instructorEmail,
          otherInstructorEmail,
          studentEmail,
          nonEnrolledStudentEmail,
        ],
      },
    });
    await Category.deleteMany({ slug: "phase9-learning-cat" });
    await Course.deleteMany({ slug: { $regex: /phase9-learning/ } });

    const hashedPassword = await hashPassword(defaultPassword);

    const admin = await User.create({
      name: "Phase9 Admin",
      email: adminEmail,
      password: hashedPassword,
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    adminId = admin._id;

    const instructor = await User.create({
      name: "Phase9 Instructor",
      email: instructorEmail,
      password: hashedPassword,
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    instructorId = instructor._id;

    const otherInstructor = await User.create({
      name: "Phase9 Other Instructor",
      email: otherInstructorEmail,
      password: hashedPassword,
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    otherInstructorId = otherInstructor._id;

    const student = await User.create({
      name: "Phase9 Student",
      email: studentEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentId = student._id;

    const nonEnrolled = await User.create({
      name: "Phase9 Non-Enrolled Student",
      email: nonEnrolledStudentEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    nonEnrolledStudentId = nonEnrolled._id;

    // Login cookies
    const [admRes, instRes, otherInstRes, stuRes, nonEnrRes] = await Promise.all([
      request(app).post("/api/v1/auth/login").send({ email: adminEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: instructorEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: otherInstructorEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: studentEmail, password: defaultPassword }),
      request(app).post("/api/v1/auth/login").send({ email: nonEnrolledStudentEmail, password: defaultPassword }),
    ]);

    adminCookie = admRes.headers["set-cookie"][0];
    instructorCookie = instRes.headers["set-cookie"][0];
    otherInstructorCookie = otherInstRes.headers["set-cookie"][0];
    studentCookie = stuRes.headers["set-cookie"][0];
    nonEnrolledStudentCookie = nonEnrRes.headers["set-cookie"][0];

    // Seed Category
    const cat = await Category.create({
      name: "Phase 9 Learning Category",
      slug: "phase9-learning-cat",
    });
    categoryId = cat._id;

    // Seed Courses
    const freeCourse = await Course.create({
      title: "Phase9 Free Intro Course",
      slug: "phase9-learning-free-course",
      description: "A free course open to instant enrollment",
      category: categoryId,
      instructor: instructorId,
      price: 0,
      status: COURSE_STATUS.PUBLISHED,
    });
    freeCourseId = freeCourse._id;

    const paidCourse = await Course.create({
      title: "Phase9 Paid Pro Course",
      slug: "phase9-learning-paid-course",
      description: "A paid course requiring checkout",
      category: categoryId,
      instructor: instructorId,
      price: 1500,
      status: COURSE_STATUS.PUBLISHED,
    });
    paidCourseId = paidCourse._id;

    // Seed 2 lessons for the free course
    const les1 = await Lesson.create({
      course: freeCourseId,
      title: "Lesson 1: Foundations",
      type: LESSON_TYPE.VIDEO,
      videoProvider: VIDEO_PROVIDER.YOUTUBE,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      sectionTitle: "Module 1",
      sectionOrder: 1,
      order: 1,
      durationMinutes: 15,
    });
    lesson1Id = les1._id;

    const les2 = await Lesson.create({
      course: freeCourseId,
      title: "Lesson 2: Advanced Concepts",
      type: LESSON_TYPE.ARTICLE,
      articleContent: "Full comprehensive guide to advanced concepts.",
      sectionTitle: "Module 1",
      sectionOrder: 1,
      order: 2,
      durationMinutes: 20,
    });
    lesson2Id = les2._id;
  });

  after(async () => {
    await User.deleteMany({
      email: {
        $in: [
          adminEmail,
          instructorEmail,
          otherInstructorEmail,
          studentEmail,
          nonEnrolledStudentEmail,
        ],
      },
    });
    await Category.deleteMany({ slug: "phase9-learning-cat" });
    await Course.deleteMany({ slug: { $regex: /phase9-learning/ } });
    await Lesson.deleteMany({ course: { $in: [freeCourseId, paidCourseId] } });
    await Enrollment.deleteMany({ student: { $in: [studentId, nonEnrolledStudentId] } });
    await Progress.deleteMany({ student: { $in: [studentId, nonEnrolledStudentId] } });
    await disconnectDatabase();
  });

  describe("Enrollment Eligibility & Rules", () => {
    it("Student can enroll directly into a 100% free course (price === 0)", async () => {
      const res = await request(app)
        .post(`/api/v1/enrollments/free/${freeCourseId}`)
        .set("Cookie", studentCookie);

      assert.equal(res.status, 201);
      assert.equal(res.body.data.enrollment.status, "active");
      assert.equal(res.body.data.enrollment.source, "free");

      // Verify course studentsCount incremented
      const course = await Course.findById(freeCourseId);
      assert.equal(course.studentsCount, 1);
    });

    it("Rejects free enrollment attempt on a paid course (price > 0)", async () => {
      const res = await request(app)
        .post(`/api/v1/enrollments/free/${paidCourseId}`)
        .set("Cookie", studentCookie);

      assert.equal(res.status, 400);
      assert.match(res.body.message, /paid course/i);
    });

    it("Rejects duplicate free enrollment if already enrolled", async () => {
      const res = await request(app)
        .post(`/api/v1/enrollments/free/${freeCourseId}`)
        .set("Cookie", studentCookie);

      assert.equal(res.status, 400);
      assert.match(res.body.message, /already actively enrolled/i);
    });

    it("Student can list their enrolled courses via /enrollments/my-learning", async () => {
      const res = await request(app)
        .get("/api/v1/enrollments/my-learning")
        .set("Cookie", studentCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.enrollments.length, 1);
      assert.equal(res.body.data.enrollments[0].course._id.toString(), freeCourseId.toString());
      assert.equal(res.body.data.enrollments[0].percent, 0);
    });

    it("Owning Instructor can list enrolled students for their course", async () => {
      const res = await request(app)
        .get(`/api/v1/enrollments/course/${freeCourseId}/students`)
        .set("Cookie", instructorCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.students.length, 1);
      assert.equal(res.body.data.students[0].student._id.toString(), studentId.toString());
    });

    it("Another instructor cannot view enrolled students of a course they do not own", async () => {
      const res = await request(app)
        .get(`/api/v1/enrollments/course/${freeCourseId}/students`)
        .set("Cookie", otherInstructorCookie);

      assert.equal(res.status, 403);
    });

    it("Admin can view enrolled students for any course", async () => {
      const res = await request(app)
        .get(`/api/v1/enrollments/course/${freeCourseId}/students`)
        .set("Cookie", adminCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.students.length, 1);
    });
  });

  describe("Progress Tracking & Course Completion", () => {
    it("Non-enrolled student cannot view course progress (Forbidden)", async () => {
      const res = await request(app)
        .get(`/api/v1/progress/course/${freeCourseId}`)
        .set("Cookie", nonEnrolledStudentCookie);

      assert.equal(res.status, 403);
      assert.match(res.body.message, /must be enrolled/i);
    });

    it("Non-enrolled student cannot update lesson progress (Forbidden)", async () => {
      const res = await request(app)
        .post(`/api/v1/progress/lesson/${lesson1Id}`)
        .set("Cookie", nonEnrolledStudentCookie)
        .send({ completed: true });

      assert.equal(res.status, 403);
      assert.match(res.body.message, /must be enrolled/i);
    });

    it("Enrolled student marks Lesson 1 as complete -> progress updates to 50%", async () => {
      const res = await request(app)
        .post(`/api/v1/progress/lesson/${lesson1Id}`)
        .set("Cookie", studentCookie)
        .send({ completed: true });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.percent, 50); // 1 of 2 lessons = 50%
      assert.equal(res.body.data.completedCount, 1);
      assert.equal(res.body.data.isCourseCompleted, false);
      assert.ok(res.body.data.completedLessonIds.includes(lesson1Id.toString()));
    });

    it("Enrolled student marks Lesson 2 as complete -> progress reaches 100% and auto-completes enrollment", async () => {
      const res = await request(app)
        .post(`/api/v1/progress/lesson/${lesson2Id}`)
        .set("Cookie", studentCookie)
        .send({ completed: true });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.percent, 100); // 2 of 2 lessons = 100%
      assert.equal(res.body.data.isCourseCompleted, true);

      // Verify Enrollment status transitioned to 'completed'
      const enrollment = await Enrollment.findOne({
        student: studentId,
        course: freeCourseId,
      });
      assert.equal(enrollment.status, "completed");
      assert.ok(enrollment.completedAt);
      assert.equal(enrollment.progressPercent, 100);
    });

    it("Progress is persistent across subsequent retrieval requests", async () => {
      const res = await request(app)
        .get(`/api/v1/progress/course/${freeCourseId}`)
        .set("Cookie", studentCookie);

      assert.equal(res.status, 200);
      assert.equal(res.body.data.percent, 100);
      assert.equal(res.body.data.isCompleted, true);
      assert.equal(res.body.data.completedCount, 2);
    });

    it("Unmarking a lesson lowers progress percentage accordingly", async () => {
      const res = await request(app)
        .post(`/api/v1/progress/lesson/${lesson2Id}`)
        .set("Cookie", studentCookie)
        .send({ completed: false });

      assert.equal(res.status, 200);
      assert.equal(res.body.data.percent, 50);
      assert.equal(res.body.data.isCourseCompleted, false);
    });
  });
});
