const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const Enrollment = require("../src/models/Enrollment.model");
const ClassroomQuiz = require("../src/models/ClassroomQuiz.model");
const QuizAttempt = require("../src/models/QuizAttempt.model");
const Notification = require("../src/models/Notification.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, COURSE_STATUS } = require("../src/config/constants.config");

describe("Classroom Quizzes & Online Assessment API", () => {
  let adminCookie = null;
  let ownerInstructorCookie = null;
  let otherInstructorCookie = null;
  let student1Cookie = null;
  let student2Cookie = null;
  let unenrolledCookie = null;

  let ownerInstructor = null;
  let otherInstructor = null;
  let student1 = null;
  let student2 = null;
  let unenrolledStudent = null;
  let testCourse = null;
  let testCategory = null;

  let mainQuizId = null;
  let hiddenResultsQuizId = null;
  let upcomingQuizId = null;
  let draftQuizId = null;
  let attempt1Id = null;

  const ts = Date.now();
  const ownerEmail = `quiz.owner.${ts}@verdantacademy.com`;
  const otherEmail = `quiz.other.${ts}@verdantacademy.com`;
  const student1Email = `quiz.student1.${ts}@verdantacademy.com`;
  const student2Email = `quiz.student2.${ts}@verdantacademy.com`;
  const unenrolledEmail = `quiz.unenrolled.${ts}@verdantacademy.com`;
  const dayMs = 24 * 60 * 60 * 1000;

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

    ownerInstructor = await User.create({
      name: "Quiz Owner Instructor",
      email: ownerEmail,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    otherInstructor = await User.create({
      name: "Quiz Other Instructor",
      email: otherEmail,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    student1 = await User.create({
      name: "Quiz Student One",
      email: student1Email,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });
    student2 = await User.create({
      name: "Quiz Student Two",
      email: student2Email,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });
    unenrolledStudent = await User.create({
      name: "Quiz Unenrolled Student",
      email: unenrolledEmail,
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

    ownerInstructorCookie = await loginUser(ownerEmail, USER_ROLES.INSTRUCTOR);
    otherInstructorCookie = await loginUser(otherEmail, USER_ROLES.INSTRUCTOR);
    student1Cookie = await loginUser(student1Email, USER_ROLES.STUDENT);
    student2Cookie = await loginUser(student2Email, USER_ROLES.STUDENT);
    unenrolledCookie = await loginUser(unenrolledEmail, USER_ROLES.STUDENT);

    testCategory = await Category.findOne({ slug: "web-development" });
    if (!testCategory) {
      testCategory = await Category.create({
        name: "Web Development",
        slug: "web-development",
        description: "Web development",
      });
    }

    testCourse = await Course.create({
      title: `Quiz Course ${ts}`,
      slug: `quiz-course-${ts}`,
      subtitle: "Testing quizzes and evaluations",
      description: "Full description for quiz tests",
      category: testCategory._id,
      instructor: ownerInstructor._id,
      price: 49,
      status: COURSE_STATUS.PUBLISHED,
      level: "beginner",
    });

    await Enrollment.create([
      { student: student1._id, course: testCourse._id, status: "active" },
      { student: student2._id, course: testCourse._id, status: "active" },
    ]);
  });

  after(async () => {
    if (testCourse) {
      await QuizAttempt.deleteMany({ course: testCourse._id });
      await ClassroomQuiz.deleteMany({ course: testCourse._id });
      await Enrollment.deleteMany({ course: testCourse._id });
      await Course.findByIdAndDelete(testCourse._id);
    }
    const userIds = [
      ownerInstructor?._id,
      otherInstructor?._id,
      student1?._id,
      student2?._id,
      unenrolledStudent?._id,
    ].filter(Boolean);
    if (userIds.length > 0) {
      await Notification.deleteMany({ recipient: { $in: userIds } });
    }
    await User.deleteMany({
      email: {
        $in: [ownerEmail, otherEmail, student1Email, student2Email, unenrolledEmail],
      },
    });
    await disconnectDatabase();
  });

  it("1. Enforces authentication, enrollment, and instructor ownership", async () => {
    const unauth = await request(app).get(`/api/v1/classroom/${testCourse._id}/quizzes`);
    assert.equal(unauth.status, 401);

    const unenrolled = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/quizzes`)
      .set("Cookie", unenrolledCookie);
    assert.equal(unenrolled.status, 403);

    const otherInst = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes`)
      .set("Cookie", otherInstructorCookie)
      .send({
        title: "Unauthorized Quiz",
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + dayMs).toISOString(),
        durationMinutes: 15,
        status: "draft",
      });
    assert.equal(otherInst.status, 403);
  });

  it("2. Instructor creates quizzes with MCQ, True/False, Multi-select, and negative marking", async () => {
    const createRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Week 1 Assessment",
        description: "Covers HTTP, REST, and TypeScript basics.",
        instructions: "Negative marking of 1 mark applies per wrong answer.",
        durationMinutes: 20,
        startDate: new Date(Date.now() - dayMs).toISOString(),
        endDate: new Date(Date.now() + 5 * dayMs).toISOString(),
        passingMarks: 4,
        maxAttempts: 1,
        negativeMarkingEnabled: true,
        negativeMarksPerWrong: 1,
        randomizeQuestions: false,
        randomizeOptions: false,
        showResultsImmediately: true,
        showCorrectAnswers: true,
        status: "published",
        questions: [
          {
            questionText: "Which HTTP status code represents Created?",
            type: "mcq",
            marks: 4,
            options: [
              { text: "200", isCorrect: false },
              { text: "201", isCorrect: true },
              { text: "404", isCorrect: false },
            ],
            explanation: "201 Created indicates resource creation.",
          },
          {
            questionText: "TypeScript compiles to JavaScript.",
            type: "true_false",
            marks: 2,
            options: [
              { text: "True", isCorrect: true },
              { text: "False", isCorrect: false },
            ],
          },
          {
            questionText: "Select all idempotent HTTP methods:",
            type: "multiple_select",
            marks: 4,
            options: [
              { text: "GET", isCorrect: true },
              { text: "PUT", isCorrect: true },
              { text: "POST", isCorrect: false },
            ],
          },
        ],
      });
    assert.equal(createRes.status, 201);
    mainQuizId = createRes.body.data.id;
    assert.equal(createRes.body.data.totalMarks, 10);

    // Draft quiz (hidden from students)
    const draftRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Draft Quiz",
        durationMinutes: 10,
        startDate: new Date(Date.now() - dayMs).toISOString(),
        endDate: new Date(Date.now() + dayMs).toISOString(),
        status: "draft",
      });
    assert.equal(draftRes.status, 201);
    draftQuizId = draftRes.body.data.id;

    // Upcoming quiz (cannot be started early)
    const upRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Upcoming Quiz",
        durationMinutes: 15,
        startDate: new Date(Date.now() + 2 * dayMs).toISOString(),
        endDate: new Date(Date.now() + 5 * dayMs).toISOString(),
        status: "published",
        questions: [
          {
            questionText: "Sample",
            type: "true_false",
            marks: 2,
            options: [
              { text: "True", isCorrect: true },
              { text: "False", isCorrect: false },
            ],
          },
        ],
      });
    assert.equal(upRes.status, 201);
    upcomingQuizId = upRes.body.data.id;

    // Quiz with hidden results initially
    const hiddenRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Delayed Results Quiz",
        durationMinutes: 15,
        startDate: new Date(Date.now() - dayMs).toISOString(),
        endDate: new Date(Date.now() + 5 * dayMs).toISOString(),
        showResultsImmediately: false,
        status: "published",
        questions: [
          {
            questionText: "2 + 2 = 4?",
            type: "true_false",
            marks: 5,
            options: [
              { text: "True", isCorrect: true },
              { text: "False", isCorrect: false },
            ],
          },
        ],
      });
    assert.equal(hiddenRes.status, 201);
    hiddenResultsQuizId = hiddenRes.body.data.id;

    // Student sees published quizzes only & received publish notifications
    const stuList = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/quizzes`)
      .set("Cookie", student1Cookie);
    assert.equal(stuList.status, 200);
    assert.equal(stuList.body.data.quizzes.length, 3);
    assert.ok(stuList.body.data.quizzes.every((q) => q.id !== draftQuizId));
  });

  it("3. Enforces dates, hides answers before submit, prevents concurrent attempts, and evaluates negative marking", async () => {
    // Cannot start upcoming quiz
    const earlyRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes/${upcomingQuizId}/attempts/start`)
      .set("Cookie", student1Cookie);
    assert.equal(earlyRes.status, 400);

    // Start mainQuizId
    const startRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/attempts/start`)
      .set("Cookie", student1Cookie);
    assert.equal(startRes.status, 201);
    attempt1Id = startRes.body.data.id;
    const questions = startRes.body.data.questions;

    // Correct answers MUST NOT be exposed while in_progress
    for (const q of questions) {
      assert.equal(q.explanation, undefined);
      for (const opt of q.options) {
        assert.equal(opt.isCorrect, undefined);
      }
    }

    // Concurrent second start attempt must fail with 409
    const dupRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/attempts/start`)
      .set("Cookie", student1Cookie);
    assert.equal(dupRes.status, 409);

    // Save answers:
    // Q1 (4 marks): select "201" (correct -> +4)
    const q1 = questions[0];
    const opt201 = q1.options.find((o) => o.text === "201");
    await request(app)
      .put(
        `/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/attempts/${attempt1Id}/answer`
      )
      .set("Cookie", student1Cookie)
      .send({ questionId: q1.id, selectedOptionIds: [opt201.id], markedForReview: true });

    // Q2 (2 marks): select "False" (wrong -> -1 negative marking)
    const q2 = questions[1];
    const optFalse = q2.options.find((o) => o.text === "False");
    await request(app)
      .put(
        `/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/attempts/${attempt1Id}/answer`
      )
      .set("Cookie", student1Cookie)
      .send({ questionId: q2.id, selectedOptionIds: [optFalse.id] });

    // Q3 (4 marks): leave unattempted (0 marks, no negative mark)

    // Another student cannot view or modify student1's attempt
    const s2Get = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/attempts/${attempt1Id}`)
      .set("Cookie", student2Cookie);
    assert.equal(s2Get.status, 403);

    // Submit attempt -> +4 - 1 = 3 / 10 (30%), failed (passingMarks = 4)
    const submitRes = await request(app)
      .post(
        `/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/attempts/${attempt1Id}/submit`
      )
      .set("Cookie", student1Cookie);
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.body.data.status, "submitted");
    assert.equal(submitRes.body.data.correctCount, 1);
    assert.equal(submitRes.body.data.incorrectCount, 1);
    assert.equal(submitRes.body.data.unattemptedCount, 1);
    assert.equal(submitRes.body.data.marksObtained, 3);
    assert.equal(submitRes.body.data.percentage, 30);
    assert.equal(submitRes.body.data.isPassed, false);

    // Cannot modify answer after submission
    const afterSubEdit = await request(app)
      .put(
        `/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/attempts/${attempt1Id}/answer`
      )
      .set("Cookie", student1Cookie)
      .send({ questionId: q2.id, selectedOptionIds: [] });
    assert.equal(afterSubEdit.status, 400);

    // Max attempts (1) reached -> cannot start another attempt
    const overLimit = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/attempts/start`)
      .set("Cookie", student1Cookie);
    assert.equal(overLimit.status, 403);
  });

  it("4. Auto-submits expired timer attempts and respects result visibility settings", async () => {
    // Student1 starts hiddenResultsQuizId, then we expire its expiresAt in DB to test server-side auto-submit
    const startHidden = await request(app)
      .post(
        `/api/v1/classroom/${testCourse._id}/quizzes/${hiddenResultsQuizId}/attempts/start`
      )
      .set("Cookie", student1Cookie);
    assert.equal(startHidden.status, 201);
    const hiddenAttId = startHidden.body.data.id;
    const hq = startHidden.body.data.questions[0];
    const optTrue = hq.options.find((o) => o.text === "True");

    await request(app)
      .put(
        `/api/v1/classroom/${testCourse._id}/quizzes/${hiddenResultsQuizId}/attempts/${hiddenAttId}/answer`
      )
      .set("Cookie", student1Cookie)
      .send({ questionId: hq.id, selectedOptionIds: [optTrue.id] });

    // Force expiresAt into the past to simulate timer expiration
    await QuizAttempt.findByIdAndUpdate(hiddenAttId, {
      expiresAt: new Date(Date.now() - 5000),
    });

    // Fetching attempt triggers server-side auto-submission, while hiding scores because showResultsImmediately is false
    const fetched = await request(app)
      .get(
        `/api/v1/classroom/${testCourse._id}/quizzes/${hiddenResultsQuizId}/attempts/${hiddenAttId}`
      )
      .set("Cookie", student1Cookie);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.data.status, "auto_submitted");
    assert.equal(fetched.body.data.resultsVisible, false);
    assert.equal(fetched.body.data.marksObtained, undefined);

    // Instructor releases results -> student receives notification and can now see score
    const releaseRes = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/quizzes/${hiddenResultsQuizId}`)
      .set("Cookie", ownerInstructorCookie)
      .send({ showResultsImmediately: true });
    assert.equal(releaseRes.status, 200);

    const fetchedAfterRelease = await request(app)
      .get(
        `/api/v1/classroom/${testCourse._id}/quizzes/${hiddenResultsQuizId}/attempts/${hiddenAttId}`
      )
      .set("Cookie", student1Cookie);
    assert.equal(fetchedAfterRelease.body.data.resultsVisible, true);
    assert.equal(fetchedAfterRelease.body.data.marksObtained, 5);
  });

  it("5. Instructor views attempts, sends reminder without duplicates, and Admin moderates", async () => {
    const attemptsRes = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/attempts`)
      .set("Cookie", ownerInstructorCookie);
    assert.equal(attemptsRes.status, 200);
    assert.equal(attemptsRes.body.data.stats.completedAttempts, 1);

    const remind1 = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/remind`)
      .set("Cookie", ownerInstructorCookie);
    assert.equal(remind1.status, 200);
    assert.equal(remind1.body.data.sentCount, 1);

    const remind2 = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/quizzes/${mainQuizId}/remind`)
      .set("Cookie", ownerInstructorCookie);
    assert.equal(remind2.status, 200);
    assert.equal(remind2.body.data.alreadySent, true);

    // Admin archives draftQuizId and deletes it
    const adminArchive = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/quizzes/${draftQuizId}`)
      .set("Cookie", adminCookie)
      .send({ status: "archived" });
    assert.equal(adminArchive.status, 200);
    assert.equal(adminArchive.body.data.status, "archived");

    const adminDel = await request(app)
      .delete(`/api/v1/classroom/${testCourse._id}/quizzes/${draftQuizId}`)
      .set("Cookie", adminCookie);
    assert.equal(adminDel.status, 200);
  });
});
