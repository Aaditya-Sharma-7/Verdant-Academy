const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const emailService = require("../src/services/email.service");

describe("Phase 1 - Resend Email Service & Templates Suite", () => {
  beforeEach(() => {
    emailService.clearDispatchedEmailHistory();
    emailService._setResendClientForTesting(null);
  });

  afterEach(() => {
    emailService.clearDispatchedEmailHistory();
    emailService._setResendClientForTesting(null);
  });

  it("1. Missing API key activates development fallback without crashing", async () => {
    assert.equal(
      emailService.isEmailConfigured(),
      false,
      "Without a live API key, isEmailConfigured must be false"
    );

    const result = await emailService.sendEmail({
      to: "learner@example.com",
      subject: "Test Simulation",
      html: "<p>Hello World</p>",
      text: "Hello World",
    });

    assert.equal(result.success, true);
    assert.equal(result.simulated, true);
    assert.ok(result.messageId.startsWith("sim_"));

    const lastEmail = emailService.getLastDispatchedEmail();
    assert.ok(lastEmail);
    assert.deepEqual(lastEmail.to, ["learner@example.com"]);
    assert.equal(lastEmail.subject, "Test Simulation");
    assert.equal(lastEmail.simulated, true);
  });

  it("2. sendVerificationEmail formats dynamic template and dispatches in fallback mode", async () => {
    const result = await emailService.sendVerificationEmail({
      to: "alex.student@example.com",
      name: "Alex Morgan",
      verificationUrl: "http://localhost:3000/verify-email?token=test_verify_token_123",
      expiresHours: 24,
    });

    assert.equal(result.success, true);
    assert.equal(result.simulated, true);

    const last = emailService.getLastDispatchedEmail();
    assert.ok(last);
    assert.deepEqual(last.to, ["alex.student@example.com"]);
    assert.ok(last.subject.includes("Verify your email"));
    assert.ok(last.html.includes("Alex Morgan"));
    assert.ok(last.html.includes("http://localhost:3000/verify-email?token=test_verify_token_123"));
    assert.ok(last.html.includes("24 hours"));
    assert.ok(last.text.includes("Alex Morgan"));
    assert.ok(last.text.includes("http://localhost:3000/verify-email?token=test_verify_token_123"));
  });

  it("3. sendPasswordResetEmail formats dynamic template and includes security notice", async () => {
    const result = await emailService.sendPasswordResetEmail({
      to: "instructor.elena@example.com",
      name: "Elena Vance",
      resetUrl: "http://localhost:3000/reset-password?token=test_reset_token_456",
      expiresMinutes: 15,
    });

    assert.equal(result.success, true);
    assert.equal(result.simulated, true);

    const last = emailService.getLastDispatchedEmail();
    assert.ok(last);
    assert.deepEqual(last.to, ["instructor.elena@example.com"]);
    assert.ok(last.subject.includes("Reset your password"));
    assert.ok(last.html.includes("Elena Vance"));
    assert.ok(last.html.includes("http://localhost:3000/reset-password?token=test_reset_token_456"));
    assert.ok(last.html.includes("15 minutes"));
    assert.ok(last.text.includes("15 minutes"));
  });

  it("4. sendAccountNotificationEmail formats dynamic title, message, and action CTA", async () => {
    const result = await emailService.sendAccountNotificationEmail({
      to: "student@example.com",
      name: "David Kim",
      title: "Course Enrollment Confirmed",
      message: "You have successfully enrolled in Modern Next.js Architecture.",
      actionUrl: "http://localhost:3000/student/courses",
      actionText: "Go to My Courses",
    });

    assert.equal(result.success, true);

    const last = emailService.getLastDispatchedEmail();
    assert.ok(last);
    assert.deepEqual(last.to, ["student@example.com"]);
    assert.ok(last.subject.includes("Course Enrollment Confirmed"));
    assert.ok(last.html.includes("David Kim"));
    assert.ok(last.html.includes("You have successfully enrolled"));
    assert.ok(last.html.includes("Go to My Courses"));
    assert.ok(last.html.includes("http://localhost:3000/student/courses"));
  });

  it("5. Mocked live Resend client dispatches successfully with message ID", async () => {
    let sentPayload = null;
    const mockResend = {
      emails: {
        send: async (payload) => {
          sentPayload = payload;
          return {
            data: { id: "res_live_mock_msg_98765" },
            error: null,
          };
        },
      },
    };

    emailService._setResendClientForTesting(mockResend);
    assert.equal(emailService.isEmailConfigured(), true);

    const result = await emailService.sendEmail({
      to: "live.student@example.com",
      subject: "Live Resend Subject",
      html: "<p>Live content</p>",
      text: "Live content",
    });

    assert.equal(result.success, true);
    assert.equal(result.simulated, false);
    assert.equal(result.messageId, "res_live_mock_msg_98765");

    assert.ok(sentPayload);
    assert.deepEqual(sentPayload.to, ["live.student@example.com"]);
    assert.equal(sentPayload.subject, "Live Resend Subject");
  });

  it("6. Resend API rejection error is handled gracefully without crashing", async () => {
    const mockResend = {
      emails: {
        send: async () => {
          return {
            data: null,
            error: {
              name: "validation_error",
              message: "Domain not verified on Resend",
            },
          };
        },
      },
    };

    emailService._setResendClientForTesting(mockResend);

    const result = await emailService.sendEmail({
      to: "unverified@example.com",
      subject: "Test Domain Error",
      html: "<p>Error test</p>",
    });

    assert.equal(result.success, false);
    assert.ok(result.error.includes("Domain not verified"));
  });

  it("7. Network or socket exception during dispatch is caught safely", async () => {
    const mockResend = {
      emails: {
        send: async () => {
          throw new Error("ENOTFOUND api.resend.com connection timeout");
        },
      },
    };

    emailService._setResendClientForTesting(mockResend);

    const result = await emailService.sendEmail({
      to: "timeout@example.com",
      subject: "Test Exception Handling",
      html: "<p>Timeout test</p>",
    });

    assert.equal(result.success, false);
    assert.ok(result.error.includes("ENOTFOUND"));
  });

  it("8. Missing required parameters returns error without crashing", async () => {
    const missingTo = await emailService.sendEmail({
      to: "",
      subject: "No recipient",
      html: "<p>Test</p>",
    });
    assert.equal(missingTo.success, false);
    assert.ok(missingTo.error.includes("Missing required email parameters"));

    const missingSubject = await emailService.sendEmail({
      to: "valid@example.com",
      subject: "",
      html: "<p>Test</p>",
    });
    assert.equal(missingSubject.success, false);
    assert.ok(missingSubject.error.includes("Missing required email parameters"));

    const missingHtml = await emailService.sendEmail({
      to: "valid@example.com",
      subject: "No HTML",
      html: "",
    });
    assert.equal(missingHtml.success, false);
    assert.ok(missingHtml.error.includes("Missing required email parameters"));
  });
});
