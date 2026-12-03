const { Resend } = require("resend");
const env = require("../config/env.config");
const logger = require("../utils/logger");

/**
 * Verdant Academy - Email Service
 * Powered by Resend with safe development and test simulation fallbacks.
 * Never throws uncaught exceptions to ensure caller stability.
 */

// Initialize Resend client if valid API key is available
let resendClient = null;
if (env.RESEND_API_KEY && typeof env.RESEND_API_KEY === "string" && env.RESEND_API_KEY.startsWith("re_")) {
  try {
    resendClient = new Resend(env.RESEND_API_KEY);
  } catch (err) {
    logger.warn(`[EMAIL] Failed to initialize Resend client: ${err.message}`);
  }
}

// In-memory record of the last dispatched email (useful for unit tests and inspection)
let lastDispatchedEmail = null;

/**
 * Checks whether live Resend email sending is active
 * @returns {boolean}
 */
function isEmailConfigured() {
  return Boolean(resendClient && env.EMAIL_NOTIFICATION_ENABLED !== false);
}

/**
 * Retrieves the last dispatched email record (live or simulated)
 * @returns {Object|null}
 */
function getLastDispatchedEmail() {
  return lastDispatchedEmail;
}

/**
 * Clears the in-memory dispatch history
 */
function clearDispatchedEmailHistory() {
  lastDispatchedEmail = null;
}

/**
 * Test helper: Injects a mock Resend client for unit testing
 * @param {Object|null} client Mock client or null
 */
function _setResendClientForTesting(client) {
  resendClient = client;
}

/**
 * Escapes HTML entities to prevent injection in generated emails
 * @param {string} str 
 * @returns {string}
 */
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ---------------------------------------------------------------------------
// Reusable Branded Email Templates (Natural Neutral + Sage Green Palette)
// ---------------------------------------------------------------------------

const BRAND = {
  name: "Verdant Academy",
  primaryColor: "#16A34A",
  primaryHover: "#15803D",
  darkGreen: "#0F3E29",
  neutralBg: "#F9FAF9",
  cardBg: "#FFFFFF",
  textColor: "#1F2937",
  mutedText: "#4B5563",
  lightText: "#6B7280",
  borderColor: "#E5E7EB",
  accentBorder: "#D1FAE5",
};

/**
 * Base Email Layout Wrapper
 */
function wrapEmailLayout({ title, previewText, contentHtml, footerExtraHtml = "" }) {
  const supportEmail = env.EMAIL_SUPPORT || "support@verdantacademy.com";
  const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
  const currentYear = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <!--[if mso]>
  <style type="text/css">
    body, table, td {font-family: Arial, Helvetica, sans-serif !important;}
  </style>
  <![endif]-->
  <style type="text/css">
    body {
      margin: 0;
      padding: 0;
      background-color: ${BRAND.neutralBg};
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      color: ${BRAND.textColor};
    }
    table { border-collapse: collapse; }
    a { color: ${BRAND.primaryColor}; }
    .btn:hover { background-color: ${BRAND.primaryHover} !important; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; padding: 12px !important; }
      .card-body { padding: 24px 18px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${BRAND.neutralBg};">
  ${previewText ? `<div style="display: none; max-height: 0px; overflow: hidden; mso-hide: all;">${escapeHtml(previewText)}&zwnj;&nbsp;&zwnj;&nbsp;</div>` : ""}
  
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${BRAND.neutralBg}; padding: 32px 12px;">
    <tr>
      <td align="center">
        <!-- Main Email Container -->
        <table role="presentation" class="email-container" width="580" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; width: 100%;">
          
          <!-- Header / Brand Logo -->
          <tr>
            <td align="center" style="padding: 0 0 24px 0;">
              <a href="${escapeHtml(frontendUrl)}" style="text-decoration: none; display: inline-flex; align-items: center; gap: 8px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="background-color: ${BRAND.primaryColor}; border-radius: 8px; width: 36px; height: 36px; text-align: center; vertical-align: middle;">
                      <span style="font-size: 20px; line-height: 36px; color: #FFFFFF;">&#127793;</span>
                    </td>
                    <td style="padding-left: 10px;">
                      <span style="font-size: 20px; font-weight: 700; color: ${BRAND.darkGreen}; letter-spacing: -0.5px;">Verdant</span>
                      <span style="font-size: 20px; font-weight: 400; color: ${BRAND.textColor};">Academy</span>
                    </td>
                  </tr>
                </table>
              </a>
            </td>
          </tr>

          <!-- Card Box -->
          <tr>
            <td class="card-body" style="background-color: ${BRAND.cardBg}; border: 1px solid ${BRAND.borderColor}; border-radius: 14px; padding: 36px 32px; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);">
              ${contentHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px 16px; text-align: center; font-size: 12px; color: ${BRAND.lightText}; line-height: 1.6;">
              ${footerExtraHtml}
              <p style="margin: 0 0 8px 0;">
                Questions or need assistance? Reach out to our support team at
                <a href="mailto:${escapeHtml(supportEmail)}" style="color: ${BRAND.primaryColor}; text-decoration: none; font-weight: 500;">${escapeHtml(supportEmail)}</a>.
              </p>
              <p style="margin: 0; color: #9CA3AF;">
                &copy; ${currentYear} ${BRAND.name}. All rights reserved.<br>
                Empowering learners and creators with curated educational excellence.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * 1. Email Verification Template
 */
function generateVerificationEmail({ name, verificationUrl, expiresHours = 24 }) {
  const safeName = escapeHtml(name || "Learner");
  const safeUrl = escapeHtml(verificationUrl);
  const safeHours = escapeHtml(String(expiresHours));

  const subject = `Verify your email for ${BRAND.name}`;

  const contentHtml = `
    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: ${BRAND.textColor}; letter-spacing: -0.3px;">
      Verify Your Email Address
    </h1>
    <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: ${BRAND.mutedText};">
      Hello <strong style="color: ${BRAND.textColor};">${safeName}</strong>,
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: ${BRAND.mutedText};">
      Welcome to Verdant Academy! Please confirm your email address to activate your learner account, track your course progress, and unlock verifiable completion certificates.
    </p>

    <!-- Action Button -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0;">
      <tr>
        <td align="center" style="border-radius: 8px; background-color: ${BRAND.primaryColor};">
          <a href="${safeUrl}" target="_blank" class="btn" style="display: inline-block; padding: 14px 28px; font-size: 15px; font-weight: 600; color: #FFFFFF; text-decoration: none; border-radius: 8px; letter-spacing: 0.2px;">
            Verify Email Address &rarr;
          </a>
        </td>
      </tr>
    </table>

    <div style="background-color: ${BRAND.neutralBg}; border-left: 3px solid ${BRAND.primaryColor}; padding: 12px 16px; border-radius: 4px; margin: 24px 0;">
      <p style="margin: 0; font-size: 13px; color: ${BRAND.mutedText}; line-height: 1.5;">
        <strong>Security Notice:</strong> This verification link will expire in <strong>${safeHours} hours</strong>. If you did not create an account on Verdant Academy, you can safely ignore this email.
      </p>
    </div>

    <p style="margin: 24px 0 0 0; font-size: 12px; color: ${BRAND.lightText}; line-height: 1.5; word-break: break-all;">
      If the button above does not work, copy and paste this link into your browser:<br>
      <a href="${safeUrl}" style="color: ${BRAND.primaryColor}; text-decoration: underline;">${safeUrl}</a>
    </p>
  `;

  const html = wrapEmailLayout({
    title: subject,
    previewText: `Please verify your email address to activate your Verdant Academy account.`,
    contentHtml,
  });

  const text = `Hello ${name || "Learner"},\n\n` +
    `Welcome to Verdant Academy! Please verify your email address to activate your account:\n\n` +
    `${verificationUrl}\n\n` +
    `This link will expire in ${expiresHours} hours.\n` +
    `If you did not create an account, you can safely ignore this message.\n\n` +
    `— The Verdant Academy Team`;

  return { subject, html, text };
}

/**
 * 2. Password Reset Template
 */
function generatePasswordResetEmail({ name, resetUrl, expiresMinutes = 15 }) {
  const safeName = escapeHtml(name || "User");
  const safeUrl = escapeHtml(resetUrl);
  const safeMinutes = escapeHtml(String(expiresMinutes));

  const subject = `Reset your password for ${BRAND.name}`;

  const contentHtml = `
    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: ${BRAND.textColor}; letter-spacing: -0.3px;">
      Password Reset Request
    </h1>
    <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: ${BRAND.mutedText};">
      Hello <strong style="color: ${BRAND.textColor};">${safeName}</strong>,
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: ${BRAND.mutedText};">
      We received a request to reset the password for your Verdant Academy account. Click the button below to choose a secure new password:
    </p>

    <!-- Action Button -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0;">
      <tr>
        <td align="center" style="border-radius: 8px; background-color: ${BRAND.primaryColor};">
          <a href="${safeUrl}" target="_blank" class="btn" style="display: inline-block; padding: 14px 28px; font-size: 15px; font-weight: 600; color: #FFFFFF; text-decoration: none; border-radius: 8px; letter-spacing: 0.2px;">
            Reset Password &rarr;
          </a>
        </td>
      </tr>
    </table>

    <div style="background-color: #FEF2F2; border-left: 3px solid #EF4444; padding: 12px 16px; border-radius: 4px; margin: 24px 0;">
      <p style="margin: 0; font-size: 13px; color: #991B1B; line-height: 1.5;">
        <strong>Important:</strong> This single-use link is valid for <strong>${safeMinutes} minutes</strong>. If you did not request a password reset, please ignore this email or reach out to support if you suspect unauthorized activity.
      </p>
    </div>

    <p style="margin: 24px 0 0 0; font-size: 12px; color: ${BRAND.lightText}; line-height: 1.5; word-break: break-all;">
      Button not working? Copy and paste this URL into your browser:<br>
      <a href="${safeUrl}" style="color: ${BRAND.primaryColor}; text-decoration: underline;">${safeUrl}</a>
    </p>
  `;

  const html = wrapEmailLayout({
    title: subject,
    previewText: `Instructions to securely reset your Verdant Academy password.`,
    contentHtml,
  });

  const text = `Hello ${name || "User"},\n\n` +
    `We received a request to reset your Verdant Academy password. Use the link below to choose a new password:\n\n` +
    `${resetUrl}\n\n` +
    `This single-use link expires in ${expiresMinutes} minutes.\n` +
    `If you did not request this reset, you can safely ignore this email.\n\n` +
    `— The Verdant Academy Team`;

  return { subject, html, text };
}

/**
 * 3. General Account Notification Template
 */
function generateNotificationEmail({ name, title, message, actionUrl = "", actionText = "" }) {
  const safeName = escapeHtml(name || "User");
  const safeTitle = escapeHtml(title || "Account Notification");
  const safeMessage = escapeHtml(message || "").replace(/\n/g, "<br>");
  const safeActionUrl = escapeHtml(actionUrl);
  const safeActionText = escapeHtml(actionText || "View in Verdant Academy");

  const subject = `${title ? `${title} | ` : ""}${BRAND.name}`;

  const buttonHtml = actionUrl ? `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0 16px 0;">
      <tr>
        <td align="center" style="border-radius: 8px; background-color: ${BRAND.primaryColor};">
          <a href="${safeActionUrl}" target="_blank" class="btn" style="display: inline-block; padding: 13px 26px; font-size: 15px; font-weight: 600; color: #FFFFFF; text-decoration: none; border-radius: 8px;">
            ${safeActionText} &rarr;
          </a>
        </td>
      </tr>
    </table>
  ` : "";

  const contentHtml = `
    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: ${BRAND.textColor}; letter-spacing: -0.3px;">
      ${safeTitle}
    </h1>
    <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: ${BRAND.mutedText};">
      Hello <strong style="color: ${BRAND.textColor};">${safeName}</strong>,
    </p>
    <div style="font-size: 15px; line-height: 1.6; color: ${BRAND.mutedText}; margin: 0 0 20px 0;">
      ${safeMessage}
    </div>

    ${buttonHtml}
  `;

  const html = wrapEmailLayout({
    title: subject,
    previewText: title || "New notification from Verdant Academy",
    contentHtml,
  });

  const text = `Hello ${name || "User"},\n\n` +
    `${title}\n\n` +
    `${message}\n\n` +
    (actionUrl ? `Take action here: ${actionUrl}\n\n` : "") +
    `— The Verdant Academy Team`;

  return { subject, html, text };
}

// ---------------------------------------------------------------------------
// Core Email Dispatch Functionality
// ---------------------------------------------------------------------------

/**
 * Base email dispatcher.
 * Safely dispatches via Resend if configured; otherwise gracefully records in
 * simulated development mode. NEVER throws an unhandled error to the caller.
 *
 * @param {Object} options
 * @param {string|string[]} options.to Recipient email address(es)
 * @param {string} options.subject Email subject
 * @param {string} options.html HTML email content
 * @param {string} [options.text] Plain-text fallback content
 * @param {string} [options.from] Optional sender override
 * @returns {Promise<{ success: boolean, messageId?: string, simulated?: boolean, error?: string }>}
 */
async function sendEmail({ to, subject, html, text = "", from = env.EMAIL_FROM }) {
  if (!to || !subject || !html) {
    const errorMsg = "Missing required email parameters: 'to', 'subject', and 'html' are required.";
    logger.warn(`[EMAIL] ${errorMsg}`);
    return { success: false, error: errorMsg };
  }

  const recipients = Array.isArray(to) ? to : [to];
  const primaryRecipient = recipients[0];

  // 1. If Resend is NOT configured or notifications are disabled: Run Safe Simulation Fallback
  if (!isEmailConfigured()) {
    const simulatedMessageId = `sim_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    lastDispatchedEmail = {
      to: recipients,
      from,
      subject,
      html,
      text,
      messageId: simulatedMessageId,
      simulated: true,
      timestamp: new Date(),
    };

    logger.info(
      `[EMAIL SIMULATOR] Simulated dispatch: "${subject}" to ${primaryRecipient} (Live Resend key not configured).`
    );

    return {
      success: true,
      messageId: simulatedMessageId,
      simulated: true,
    };
  }

  // 2. Live Resend Dispatch
  try {
    const response = await resendClient.emails.send({
      from,
      to: recipients,
      subject,
      html,
      text: text || undefined,
    });

    if (response && response.error) {
      const errMsg = response.error.message || JSON.stringify(response.error);
      logger.error(`[EMAIL ERROR] Resend rejected dispatch to ${primaryRecipient}: ${errMsg}`);
      return {
        success: false,
        error: errMsg,
      };
    }

    const messageId = response?.data?.id || `res_${Date.now()}`;
    lastDispatchedEmail = {
      to: recipients,
      from,
      subject,
      html,
      text,
      messageId,
      simulated: false,
      timestamp: new Date(),
    };

    logger.info(`[EMAIL] Successfully sent "${subject}" to ${primaryRecipient} (Message ID: ${messageId})`);

    return {
      success: true,
      messageId,
      simulated: false,
    };
  } catch (err) {
    // Catch-all: Ensure external network or API issues never crash the main application
    const errMsg = err instanceof Error ? err.message : String(err);
    logger.error(`[EMAIL FATAL] Unexpected failure dispatching email to ${primaryRecipient}: ${errMsg}`);
    return {
      success: false,
      error: errMsg,
    };
  }
}

// ---------------------------------------------------------------------------
// High-Level Email Methods
// ---------------------------------------------------------------------------

/**
 * Send an email verification link to a user
 */
async function sendVerificationEmail({ to, name, verificationUrl, expiresHours = 24 }) {
  const template = generateVerificationEmail({ name, verificationUrl, expiresHours });
  return sendEmail({
    to,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

/**
 * Send a password reset link to a user
 */
async function sendPasswordResetEmail({ to, name, resetUrl, expiresMinutes = 15 }) {
  const template = generatePasswordResetEmail({ name, resetUrl, expiresMinutes });
  return sendEmail({
    to,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

/**
 * Send a general account or platform notification email to a user
 */
async function sendAccountNotificationEmail({ to, name, title, message, actionUrl = "", actionText = "" }) {
  const template = generateNotificationEmail({ name, title, message, actionUrl, actionText });
  return sendEmail({
    to,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendAccountNotificationEmail,
  isEmailConfigured,
  getLastDispatchedEmail,
  clearDispatchedEmailHistory,
  _setResendClientForTesting,
  templates: {
    generateVerificationEmail,
    generatePasswordResetEmail,
    generateNotificationEmail,
  },
};
