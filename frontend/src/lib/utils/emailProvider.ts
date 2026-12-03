export interface EmailProviderInfo {
  providerName: string;
  url: string;
  isWebmail: boolean;
  domain: string;
}

/**
 * Resolves the appropriate email provider URL and name based on email domain.
 * Supports webmail direct inboxes for Gmail, Outlook, Yahoo, iCloud, Proton,
 * and falls back to a mailto: link for unrecognized or custom domains.
 */
export function getEmailProviderInfo(email: string): EmailProviderInfo {
  const cleanEmail = (email || "").trim().toLowerCase();
  const domain = cleanEmail.includes("@") ? cleanEmail.split("@")[1].trim() : "";

  // 1. Google (Gmail / Google Workspace)
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return {
      providerName: "Gmail",
      url: "https://mail.google.com/",
      isWebmail: true,
      domain,
    };
  }

  // 2. Microsoft (Outlook, Hotmail, Live, MSN)
  if (
    domain === "outlook.com" ||
    domain === "hotmail.com" ||
    domain === "live.com" ||
    domain === "msn.com"
  ) {
    return {
      providerName: "Outlook",
      url: "https://outlook.live.com/mail/0/inbox",
      isWebmail: true,
      domain,
    };
  }

  // 3. Yahoo Mail
  if (
    domain === "yahoo.com" ||
    domain === "ymail.com" ||
    domain === "rocketmail.com" ||
    domain.startsWith("yahoo.")
  ) {
    return {
      providerName: "Yahoo Mail",
      url: "https://mail.yahoo.com/",
      isWebmail: true,
      domain,
    };
  }

  // 4. Apple iCloud Mail
  if (domain === "icloud.com" || domain === "me.com" || domain === "mac.com") {
    return {
      providerName: "iCloud Mail",
      url: "https://www.icloud.com/mail",
      isWebmail: true,
      domain,
    };
  }

  // 5. Proton Mail
  if (domain === "proton.me" || domain === "protonmail.com") {
    return {
      providerName: "Proton Mail",
      url: "https://mail.proton.me/",
      isWebmail: true,
      domain,
    };
  }

  // 6. Generic fallback: default system mailto handler
  return {
    providerName: "Email App",
    url: cleanEmail ? `mailto:${cleanEmail}` : "mailto:",
    isWebmail: false,
    domain,
  };
}
