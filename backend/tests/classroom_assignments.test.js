const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const Enrollment = require("../src/models/Enrollment.model");
const ClassroomAssignment = require("../src/models/ClassroomAssignment.model");
const AssignmentSubmission = require("../src/models/AssignmentSubmission.model");
const Notification = require("../src/models/Notification.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, COURSE_STATUS } = require("../src/config/constants.config");

describe("Classroom Assignments & Submissions API", () => {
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

  let openAssignmentId = null;
  let upcomingAssignmentId = null;
  let lateAssignmentId = null;
  let draftAssignmentId = null;
  let student1SubmissionId = null;

  const ts = Date.now();
  const ownerEmail = `asgn.owner.${ts}@verdantacademy.com`;
  const otherEmail = `asgn.other.${ts}@verdantacademy.com`;
  const student1Email = `asgn.student1.${ts}@verdantacademy.com`;
  const student2Email = `asgn.student2.${ts}@verdantacademy.com`;
  const unenrolledEmail = `asgn.unenrolled.${ts}@verdantacademy.com`;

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
      name: "Assign Owner Instructor",
      email: ownerEmail,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    otherInstructor = await User.create({
      name: "Assign Other Instructor",
      email: otherEmail,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    student1 = await User.create({
      name: "Assign Student One",
      email: student1Email,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });
    student2 = await User.create({
      name: "Assign Student Two",
      email: student2Email,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });
    unenrolledStudent = await User.create({
      name: "Assign Unenrolled Student",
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
      title: `Assignments Course ${ts}`,
      slug: `assignments-course-${ts}`,
      subtitle: "Testing assignments and submissions",
      description: "Full description for assignments tests",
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
      await AssignmentSubmission.deleteMany({ course: testCourse._id });
      await ClassroomAssignment.deleteMany({ course: testCourse._id });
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
    const unauth = await request(app).get(`/api/v1/classroom/${testCourse._id}/assignments`);
    assert.equal(unauth.status, 401);

    const unenrolled = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/assignments`)
      .set("Cookie", unenrolledCookie);
    assert.equal(unenrolled.status, 403);

    const otherInst = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments`)
      .set("Cookie", otherInstructorCookie)
      .send({
        title: "Unauthorized Assignment",
        description: "Should fail",
        startDate: new Date().toISOString(),
        dueDate: new Date(Date.now() + dayMs).toISOString(),
        maxMarks: 100,
      });
    assert.equal(otherInst.status, 403);
  });

  it("2. Instructor CRUDs assignments, notifies enrolled students on publish, and hides drafts", async () => {
    // Published open assignment (allows resubmission)
    const openRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Build REST API Module",
        description: "Design and test a modular Express REST API.",
        instructions: "Submit GitHub repo link and PDF architecture notes.",
        attachments: [
          {
            title: "rubric.pdf",
            url: "https://res.cloudinary.com/demo/raw/upload/rubric.pdf",
            fileType: "pdf",
          },
        ],
        startDate: new Date(Date.now() - dayMs).toISOString(),
        dueDate: new Date(Date.now() + 5 * dayMs).toISOString(),
        maxMarks: 100,
        allowResubmission: true,
        status: "published",
      });
    assert.equal(openRes.status, 201);
    openAssignmentId = openRes.body.data.id;

    // Draft assignment (should NOT notify students or appear in student list)
    const draftRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Hidden Draft Assignment",
        description: "Not published yet",
        startDate: new Date(Date.now() - dayMs).toISOString(),
        dueDate: new Date(Date.now() + 5 * dayMs).toISOString(),
        maxMarks: 50,
        status: "draft",
      });
    assert.equal(draftRes.status, 201);
    draftAssignmentId = draftRes.body.data.id;

    // Upcoming assignment (startDate in future)
    const upcomingRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Upcoming Final Capstone",
        description: "Opens next week",
        startDate: new Date(Date.now() + 2 * dayMs).toISOString(),
        dueDate: new Date(Date.now() + 10 * dayMs).toISOString(),
        maxMarks: 100,
        status: "published",
      });
    assert.equal(upcomingRes.status, 201);
    upcomingAssignmentId = upcomingRes.body.data.id;

    // Past due assignment (late submission allowed, no resubmission)
    const lateRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Week 1 Warmup",
        description: "Past due warmup",
        startDate: new Date(Date.now() - 10 * dayMs).toISOString(),
        dueDate: new Date(Date.now() - dayMs).toISOString(),
        maxMarks: 20,
        allowResubmission: false,
        allowLateSubmission: true,
        status: "published",
      });
    assert.equal(lateRes.status, 201);
    lateAssignmentId = lateRes.body.data.id;

    // Verify student1 sees only 3 published assignments (not draft)
    const studentList = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/assignments`)
      .set("Cookie", student1Cookie);
    assert.equal(studentList.status, 200);
    assert.equal(studentList.body.data.assignments.length, 3);
    assert.ok(
      studentList.body.data.assignments.every((a) => a.id !== draftAssignmentId)
    );

    // Enrolled students received publish notifications
    const s1Notifs = await Notification.find({
      recipient: student1._id,
      title: "New Course Assignment Published",
    });
    assert.equal(s1Notifs.length, 3);
  });

  it("3. Validates start date, text/link/file submissions, late status, and resubmission rules", async () => {
    // Cannot submit before startDate
    const earlyRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments/${upcomingAssignmentId}/submit`)
      .set("Cookie", student1Cookie)
      .send({ textResponse: "Too early" });
    assert.equal(earlyRes.status, 400);

    // Student1 submits open assignment with text + link + file
    const sub1Res = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments/${openAssignmentId}/submit`)
      .set("Cookie", student1Cookie)
      .send({
        textResponse: "Completed REST API with unit tests.",
        externalLink: "https://github.com/verdant/api-project",
        files: [
          {
            title: "solution.pdf",
            url: "https://res.cloudinary.com/demo/raw/upload/solution.pdf",
            fileType: "pdf",
            fileSize: 102400,
          },
        ],
      });
    assert.equal(sub1Res.status, 201);
    assert.equal(sub1Res.body.data.status, "submitted");
    assert.equal(sub1Res.body.data.attemptNumber, 1);
    student1SubmissionId = sub1Res.body.data.id;

    // Instructor receives submission notification
    const instNotifs = await Notification.find({
      recipient: ownerInstructor._id,
      title: "New Assignment Submission",
    });
    assert.equal(instNotifs.length, 1);

    // Student1 resubmits (allowed on openAssignmentId) -> preserves history
    const resubRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments/${openAssignmentId}/submit`)
      .set("Cookie", student1Cookie)
      .send({
        textResponse: "Updated REST API with integration tests.",
        externalLink: "https://github.com/verdant/api-project-v2",
      });
    assert.equal(resubRes.status, 201);
    assert.equal(resubRes.body.data.attemptNumber, 2);
    assert.equal(resubRes.body.data.history.length, 1);

    // Student1 submits lateAssignmentId -> marked late, resubmission blocked
    const lateSubRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments/${lateAssignmentId}/submit`)
      .set("Cookie", student1Cookie)
      .send({ textResponse: "Late submission" });
    assert.equal(lateSubRes.status, 201);
    assert.equal(lateSubRes.body.data.status, "late");
    assert.equal(lateSubRes.body.data.isLate, true);

    const blockedResub = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments/${lateAssignmentId}/submit`)
      .set("Cookie", student1Cookie)
      .send({ textResponse: "Second try" });
    assert.equal(blockedResub.status, 403);
  });

  it("4. Instructor filters submissions, validates marks <= maxMarks, evaluates, and notifies student", async () => {
    // List submissions for openAssignmentId: student1 submitted, student2 not_submitted
    const allSubs = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/assignments/${openAssignmentId}/submissions`)
      .set("Cookie", ownerInstructorCookie);
    assert.equal(allSubs.status, 200);
    assert.equal(allSubs.body.data.stats.submitted, 1);
    assert.equal(allSubs.body.data.stats.notSubmitted, 1);

    const notSubmittedOnly = await request(app)
      .get(
        `/api/v1/classroom/${testCourse._id}/assignments/${openAssignmentId}/submissions?status=not_submitted`
      )
      .set("Cookie", ownerInstructorCookie);
    assert.equal(notSubmittedOnly.body.data.submissions.length, 1);
    assert.equal(notSubmittedOnly.body.data.submissions[0].student.id, student2._id.toString());

    // Reject marks > maxMarks
    const overMarksRes = await request(app)
      .patch(
        `/api/v1/classroom/${testCourse._id}/assignments/${openAssignmentId}/submissions/${student1SubmissionId}/evaluate`
      )
      .set("Cookie", ownerInstructorCookie)
      .send({ marksAwarded: 150, feedback: "Too high" });
    assert.equal(overMarksRes.status, 400);

    // Valid evaluation
    const evalRes = await request(app)
      .patch(
        `/api/v1/classroom/${testCourse._id}/assignments/${openAssignmentId}/submissions/${student1SubmissionId}/evaluate`
      )
      .set("Cookie", ownerInstructorCookie)
      .send({ marksAwarded: 92, feedback: "Clean architecture and thorough tests." });
    assert.equal(evalRes.status, 200);
    assert.equal(evalRes.body.data.status, "evaluated");
    assert.equal(evalRes.body.data.marksAwarded, 92);

    // Student receives evaluation notification & sees marks/feedback
    const evalNotifs = await Notification.find({
      recipient: student1._id,
      title: "Assignment Evaluated",
    });
    assert.equal(evalNotifs.length, 1);

    const studentView = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/assignments`)
      .set("Cookie", student1Cookie);
    const evaluatedAssign = studentView.body.data.assignments.find(
      (a) => a.id === openAssignmentId
    );
    assert.equal(evaluatedAssign.submissionStatus, "evaluated");
    assert.equal(evaluatedAssign.mySubmission.marksAwarded, 92);
    assert.equal(
      evaluatedAssign.mySubmission.feedback,
      "Clean architecture and thorough tests."
    );

    // Deadline reminder sends only to student2 (who hasn't submitted) and avoids duplicates
    const remind1 = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments/${openAssignmentId}/remind`)
      .set("Cookie", ownerInstructorCookie);
    assert.equal(remind1.status, 200);
    assert.equal(remind1.body.data.sentCount, 1);

    const remind2 = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/assignments/${openAssignmentId}/remind`)
      .set("Cookie", ownerInstructorCookie);
    assert.equal(remind2.status, 200);
    assert.equal(remind2.body.data.alreadySent, true);
  });

  it("5. Admin accesses all assignments/submissions and can moderate or delete", async () => {
    const adminList = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/assignments`)
      .set("Cookie", adminCookie);
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.data.assignments.length, 4);

    const adminSubs = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/assignments/${lateAssignmentId}/submissions`)
      .set("Cookie", adminCookie);
    assert.equal(adminSubs.status, 200);
    assert.equal(adminSubs.body.data.stats.late, 1);

    const adminDel = await request(app)
      .delete(`/api/v1/classroom/${testCourse._id}/assignments/${draftAssignmentId}`)
      .set("Cookie", adminCookie);
    assert.equal(adminDel.status, 200);
  });
});
