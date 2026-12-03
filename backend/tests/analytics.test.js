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
const ClassroomAssignment = require("../src/models/ClassroomAssignment.model");
const AssignmentSubmission = require("../src/models/AssignmentSubmission.model");
const ClassroomQuiz = require("../src/models/ClassroomQuiz.model");
const QuizAttempt = require("../src/models/QuizAttempt.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, COURSE_STATUS } = require("../src/config/constants.config");

describe("Phase 6 - Course Analytics & Student Performance API", () => {
  let adminCookie = null;
  let inst1Cookie = null;
  let inst2Cookie = null;
  let stu1Cookie = null;
  let emptyStuCookie = null;

  let inst1 = null;
  let inst2 = null;
  let stu1 = null;
  let stu2 = null;
  let emptyStu = null;
  let course1 = null;
  let emptyCourse = null;
  let testCategory = null;

  const ts = Date.now();
  const inst1Email = `an.inst1.${ts}@verdantacademy.com`;
  const inst2Email = `an.inst2.${ts}@verdantacademy.com`;
  const stu1Email = `an.stu1.${ts}@verdantacademy.com`;
  const stu2Email = `an.stu2.${ts}@verdantacademy.com`;
  const emptyStuEmail = `an.empty.${ts}@verdantacademy.com`;

  before(async () => {
    await seedAdmin();
    await connectDatabase();

    const adminLoginRes = await request(app).post("/api/v1/auth/login").send({
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
      expectedRole: USER_ROLES.ADMIN,
    });
    assert.equal(adminLoginRes.status, 200);
    adminCookie = adminLoginRes.headers["set-cookie"][0];

    inst1 = await User.create({
      name: "Analytics Instructor 1",
      email: inst1Email,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    inst2 = await User.create({
      name: "Analytics Instructor 2",
      email: inst2Email,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    stu1 = await User.create({
      name: "Analytics Student 1",
      email: stu1Email,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
      phone: "9999999999",
    });
    stu2 = await User.create({
      name: "Analytics Student 2",
      email: stu2Email,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });
    emptyStu = await User.create({
      name: "Analytics Empty Student",
      email: emptyStuEmail,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });

    const loginUser = async (email, expectedRole) => {
      const res = await request(app).post("/api/v1/auth/login").send({
        email,
        password: "Password!2026",
        expectedRole,
      });
      assert.equal(res.status, 200);
      return res.headers["set-cookie"][0];
    };

    inst1Cookie = await loginUser(inst1Email, USER_ROLES.INSTRUCTOR);
    inst2Cookie = await loginUser(inst2Email, USER_ROLES.INSTRUCTOR);
    stu1Cookie = await loginUser(stu1Email, USER_ROLES.STUDENT);
    emptyStuCookie = await loginUser(emptyStuEmail, USER_ROLES.STUDENT);

    testCategory = await Category.findOne({ slug: "web-development" });
    if (!testCategory) {
      testCategory = await Category.create({
        name: "Web Development",
        slug: "web-development",
        description: "Web development",
      });
    }

    course1 = await Course.create({
      title: `Analytics Active Course ${ts}`,
      slug: `analytics-active-course-${ts}`,
      subtitle: "Course with full activity",
      description: "Analytics test course",
      category: testCategory._id,
      instructor: inst1._id,
      price: 49,
      status: COURSE_STATUS.PUBLISHED,
      level: "beginner",
    });

    emptyCourse = await Course.create({
      title: `Analytics Empty Course ${ts}`,
      slug: `analytics-empty-course-${ts}`,
      subtitle: "Course with zero enrollments",
      description: "Empty test course",
      category: testCategory._id,
      instructor: inst1._id,
      price: 29,
      status: COURSE_STATUS.PUBLISHED,
      level: "beginner",
    });

    const [lesson1, lesson2] = await Lesson.create([
      {
        course: course1._id,
        title: "Lesson 1: Intro",
        topic: "Module 1",
        order: 1,
        isPublished: true,
        status: "published",
      },
      {
        course: course1._id,
        title: "Lesson 2: Advanced",
        topic: "Module 1",
        order: 2,
        isPublished: true,
        status: "published",
      },
    ]);

    await Enrollment.create([
      { student: stu1._id, course: course1._id, status: "active" },
      { student: stu2._id, course: course1._id, status: "active" },
    ]);

    await Progress.create({
      student: stu1._id,
      course: course1._id,
      completedLessons: [{ lesson: lesson1._id, completedAt: new Date() }],
      percent: 50,
      isCompleted: false,
      lastAccessedAt: new Date(),
    });

    const assignment1 = await ClassroomAssignment.create({
      course: course1._id,
      createdBy: inst1._id,
      title: "Architecture Essay",
      description: "Write essay",
      startDate: new Date(Date.now() - 86400000),
      dueDate: new Date(Date.now() + 86400000),
      maxMarks: 100,
      status: "published",
    });

    await AssignmentSubmission.create([
      {
        assignment: assignment1._id,
        course: course1._id,
        student: stu1._id,
        status: "evaluated",
        textResponse: "My essay",
        marksAwarded: 85,
        feedback: "Well structured",
        submittedAt: new Date(),
        evaluatedAt: new Date(),
      },
      {
        assignment: assignment1._id,
        course: course1._id,
        student: stu2._id,
        status: "submitted",
        textResponse: "Pending review",
        submittedAt: new Date(),
      },
    ]);

    const quiz1 = await ClassroomQuiz.create({
      course: course1._id,
      createdBy: inst1._id,
      title: "Checkpoint Quiz",
      durationMinutes: 15,
      startDate: new Date(Date.now() - 86400000),
      endDate: new Date(Date.now() + 86400000),
      passingMarks: 5,
      status: "published",
      questions: [
        {
          questionText: "Sample Q?",
          type: "true_false",
          marks: 10,
          options: [
            { text: "True", isCorrect: true },
            { text: "False", isCorrect: false },
          ],
        },
      ],
    });

    await QuizAttempt.create({
      quiz: quiz1._id,
      course: course1._id,
      student: stu1._id,
      attemptNumber: 1,
      status: "submitted",
      startedAt: new Date(Date.now() - 60000),
      expiresAt: new Date(Date.now() + 600000),
      submittedAt: new Date(),
      timeTakenSeconds: 60,
      correctCount: 1,
      incorrectCount: 0,
      unattemptedCount: 0,
      totalMarks: 10,
      marksObtained: 10,
      percentage: 100,
      isPassed: true,
    });
  });

  after(async () => {
    const courseIds = [course1?._id, emptyCourse?._id].filter(Boolean);
    if (courseIds.length > 0) {
      await QuizAttempt.deleteMany({ course: { $in: courseIds } });
      await ClassroomQuiz.deleteMany({ course: { $in: courseIds } });
      await AssignmentSubmission.deleteMany({ course: { $in: courseIds } });
      await ClassroomAssignment.deleteMany({ course: { $in: courseIds } });
      await Progress.deleteMany({ course: { $in: courseIds } });
      await Enrollment.deleteMany({ course: { $in: courseIds } });
      await Lesson.deleteMany({ course: { $in: courseIds } });
      await Course.deleteMany({ _id: { $in: courseIds } });
    }
    await User.deleteMany({
      email: { $in: [inst1Email, inst2Email, stu1Email, stu2Email, emptyStuEmail] },
    });
    await disconnectDatabase();
  });

  it("1. Enforces role and course ownership restrictions", async () => {
    const unauth = await request(app).get("/api/v1/analytics/student");
    assert.equal(unauth.status, 401);

    const stuToInst = await request(app)
      .get("/api/v1/analytics/instructor")
      .set("Cookie", stu1Cookie);
    assert.equal(stuToInst.status, 403);

    const instToAdmin = await request(app)
      .get("/api/v1/analytics/admin")
      .set("Cookie", inst1Cookie);
    assert.equal(instToAdmin.status, 403);

    const otherInstCourse = await request(app)
      .get(`/api/v1/analytics/instructor/courses/${course1._id}/students`)
      .set("Cookie", inst2Cookie);
    assert.equal(otherInstCourse.status, 403);
  });

  it("2. Aggregates instructor course analytics, trends, and handles empty courses", async () => {
    const res = await request(app)
      .get("/api/v1/analytics/instructor?range=30d")
      .set("Cookie", inst1Cookie);
    assert.equal(res.status, 200);

    const { stats, courseComparisons, activityTrends } = res.body.data;
    assert.equal(stats.totalCourses, 2);
    assert.equal(stats.totalEnrolledStudents, 2);
    assert.equal(stats.activeStudents, 2);
    assert.equal(stats.completedLessonsTotal, 1);
    assert.equal(stats.averageQuizScorePercent, 100);
    assert.equal(stats.quizPassRate, 100);
    assert.equal(stats.pendingEvaluations, 1);
    assert.equal(stats.averageAssignmentScorePercent, 85);
    assert.ok(activityTrends.length >= 1);

    const emptyRow = courseComparisons.find(
      (c) => c.courseId === emptyCourse._id.toString()
    );
    assert.equal(emptyRow.enrolledStudents, 0);
    assert.equal(emptyRow.completionRate, 0);
  });

  it("3. Returns paginated student performance list and individual student performance without private PII", async () => {
    const listRes = await request(app)
      .get(`/api/v1/analytics/instructor/courses/${course1._id}/students?page=1&limit=1`)
      .set("Cookie", inst1Cookie);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.students.length, 1);
    assert.equal(listRes.body.data.pagination.total, 2);
    assert.equal(listRes.body.data.pagination.totalPages, 2);

    const detailRes = await request(app)
      .get(
        `/api/v1/analytics/instructor/courses/${course1._id}/students/${stu1._id}`
      )
      .set("Cookie", inst1Cookie);
    assert.equal(detailRes.status, 200);
    const d = detailRes.body.data;
    assert.equal(d.student.phone, undefined);
    assert.equal(d.progress.percent, 50);
    assert.equal(d.progress.completedLessonsCount, 1);
    assert.equal(d.progress.remainingLessonsCount, 1);
    assert.equal(d.assignments.avgMarksPercent, 85);
    assert.equal(d.assignments.items[0].feedback, "Well structured");
    assert.equal(d.quizzes.avgScorePercent, 100);
    assert.equal(d.quizzes.passedCount, 1);

    // Unenrolled student cannot be inspected
    const unenrolledRes = await request(app)
      .get(
        `/api/v1/analytics/instructor/courses/${course1._id}/students/${emptyStu._id}`
      )
      .set("Cookie", inst1Cookie);
    assert.equal(unenrolledRes.status, 404);
  });

  it("4. Student analytics returns only own learning data and handles empty student", async () => {
    const stuRes = await request(app)
      .get("/api/v1/analytics/student?range=30d")
      .set("Cookie", stu1Cookie);
    assert.equal(stuRes.status, 200);
    assert.equal(stuRes.body.data.stats.enrolledCoursesCount, 1);
    assert.equal(stuRes.body.data.stats.overallProgressPercent, 50);
    assert.equal(stuRes.body.data.stats.totalCompletedLessons, 1);
    assert.equal(stuRes.body.data.stats.averageAssignmentPercent, 85);
    assert.equal(stuRes.body.data.stats.averageQuizPercent, 100);
    assert.equal(stuRes.body.data.stats.quizzesPassed, 1);

    const emptyRes = await request(app)
      .get("/api/v1/analytics/student?range=30d")
      .set("Cookie", emptyStuCookie);
    assert.equal(emptyRes.status, 200);
    assert.equal(emptyRes.body.data.stats.enrolledCoursesCount, 0);
    assert.equal(emptyRes.body.data.courseProgress.length, 0);
  });

  it("5. Admin platform-wide analytics aggregates across all courses with pagination", async () => {
    const adminRes = await request(app)
      .get("/api/v1/analytics/admin?range=30d&page=1&limit=5")
      .set("Cookie", adminCookie);
    assert.equal(adminRes.status, 200);
    const data = adminRes.body.data;
    assert.ok(data.stats.totalStudents >= 3);
    assert.ok(data.stats.totalCourses >= 2);
    assert.ok(data.stats.totalEnrollments >= 2);
    assert.ok(data.courseAnalytics.length <= 5);
    assert.ok(Array.isArray(data.topCourses));
  });
});
