import type { LegalDocument } from "@/types";

export const PRIVACY_POLICY: LegalDocument = {
  title: "Privacy Policy",
  subtitle: "How Verdant Academy handles information across our frontend demonstration platform.",
  lastUpdated: "November 1, 2026",
  disclaimer:
    "Placeholder Legal Notice: This document contains structured placeholder content created for UI demonstration and must be reviewed and customized by qualified legal counsel before production deployment.",
  sections: [
    {
      id: "overview",
      title: "1. Overview & Scope",
      paragraphs: [
        "Verdant Academy respects your privacy and is committed to transparent data practices. This placeholder Privacy Policy outlines the types of information a production learning platform typically collects, how it is used, and the choices available to learners and instructors.",
        "Note that in this frontend-only demonstration build, no backend servers, external databases, or third-party tracking pipelines receive your inputs.",
      ],
    },
    {
      id: "information-collected",
      title: "2. Information You Provide",
      paragraphs: [
        "When interacting with forms such as Contact inquiries, course wishlists, or simulated cart tools, information is processed locally in your browser session.",
      ],
      bullets: [
        "Contact inquiries: name, email address, subject, and message content submitted for UI feedback.",
        "Preferences: locally persisted wishlist IDs, cart selections, and demo coupon codes stored in browser LocalStorage.",
        "Technical metadata: standard viewport and accessibility preferences handled by your browser.",
      ],
    },
    {
      id: "how-we-use",
      title: "3. How Information Is Used",
      paragraphs: [
        "In a production environment, collected details would be used strictly to deliver purchased courses, generate completion certificates, provide learner support, and maintain platform security.",
      ],
      bullets: [
        "Delivering on-demand course access and saving lesson progress.",
        "Responding to learner and instructor support requests.",
        "Issuing verifiable certificates of completion.",
      ],
    },
    {
      id: "cookies-storage",
      title: "4. Local Storage & Session Data",
      paragraphs: [
        "This demonstration uses browser LocalStorage solely for non-sensitive UI convenience such as keeping track of courses you added to your wishlist or cart while exploring the site. No passwords or payment card details are ever stored.",
      ],
    },
    {
      id: "your-rights",
      title: "5. Your Privacy Rights & Contact",
      paragraphs: [
        "You may clear locally stored wishlist and cart preferences at any time through your browser settings or via the cart drawer controls. For questions regarding this placeholder policy, reach out through our Contact page or at privacy@verdantacademy.example.",
      ],
    },
  ],
};

export const TERMS_AND_CONDITIONS: LegalDocument = {
  title: "Terms & Conditions",
  subtitle: "Guidelines governing use of Verdant Academy courses, content, and community spaces.",
  lastUpdated: "November 1, 2026",
  disclaimer:
    "Placeholder Legal Notice: These Terms & Conditions are placeholder content prepared for demonstration purposes and require formal legal review prior to commercial launch.",
  sections: [
    {
      id: "acceptance",
      title: "1. Acceptance of Terms",
      paragraphs: [
        "By accessing or browsing Verdant Academy, you agree to abide by these placeholder Terms & Conditions and all applicable laws. If you do not agree with any provision, please discontinue use of the platform.",
      ],
    },
    {
      id: "course-license",
      title: "2. Course Enrollment & Personal License",
      paragraphs: [
        "When you enroll in a course on Verdant Academy, you receive a personal, non-exclusive, non-transferable license to view course lessons and use downloadable starter resources for your own learning and professional projects.",
      ],
      bullets: [
        "You may download included templates and reference code for personal or internal work.",
        "You may not redistribute, resell, or publicly mirror paid course videos or curricula.",
        "Instructor materials remain the intellectual property of their respective authors.",
      ],
    },
    {
      id: "pricing-promotions",
      title: "3. Pricing, Free Courses & Promotions",
      paragraphs: [
        "Course prices displayed across the catalog are shown for demonstration purposes. Promotional coupon codes and discounts may carry expiration windows or eligibility conditions.",
      ],
    },
    {
      id: "instructor-standards",
      title: "4. Instructor Contributions & Quality",
      paragraphs: [
        "Instructors commit to providing accurate, original educational materials and treating learners respectfully in Q&A and review replies. Verdant Academy reserves the right to review or unpublish courses that fail quality standards.",
      ],
    },
    {
      id: "limitations",
      title: "5. Platform Availability & Updates",
      paragraphs: [
        "We strive to keep all learning materials accessible and up to date, and we may refine features, course syllabi, or these placeholder terms periodically.",
      ],
    },
  ],
};

export const REFUND_POLICY: LegalDocument = {
  title: "Refund Policy",
  subtitle: "Clear, fair refund expectations for course enrollments on Verdant Academy.",
  lastUpdated: "November 1, 2026",
  disclaimer:
    "Placeholder Legal Notice: This Refund Policy is sample placeholder copy for frontend demonstration and should be finalized by legal and finance teams before accepting live payments.",
  sections: [
    {
      id: "eligibility",
      title: "1. 14-Day Satisfaction Guarantee",
      paragraphs: [
        "We want every learner to feel confident when choosing a course. Eligible paid course purchases may be refunded within 14 calendar days of enrollment if the course does not meet your expectations.",
      ],
      bullets: [
        "The request is submitted within 14 days of the original purchase date.",
        "Course completion has not exceeded 30% of the total curriculum lessons.",
        "A Certificate of Completion has not yet been generated for the course.",
      ],
    },
    {
      id: "non-refundable",
      title: "2. Non-Refundable Situations",
      paragraphs: [
        "To protect instructors and prevent abuse, refunds generally cannot be granted when most of a course has already been consumed or downloaded, or when multiple repeated refund requests indicate policy misuse.",
      ],
    },
    {
      id: "how-to-request",
      title: "3. How to Request a Refund",
      paragraphs: [
        "In a live environment, learners can submit a refund request directly from their Order History or by contacting support with their Order ID and reason.",
      ],
      bullets: [
        "Include your Order ID and the course title.",
        "Briefly share what did not match your expectations so instructors can improve.",
        "Approved refunds return to the original payment method within 3–5 business days.",
      ],
    },
    {
      id: "free-previews",
      title: "4. Encouraging Free Previews First",
      paragraphs: [
        "Every course on Verdant Academy includes free preview lessons and a complete curriculum breakdown so you can evaluate teaching style, pacing, and prerequisites before purchasing.",
      ],
    },
  ],
};

