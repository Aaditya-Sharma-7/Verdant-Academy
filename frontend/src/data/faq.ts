import type { FAQCategory, FAQItem } from "@/types";

export const FAQ_CATEGORIES: FAQCategory[] = [
  "General",
  "Courses",
  "Payments",
  "Student Account",
  "Instructor Account",
  "Certificates",
  "Refunds",
];

export const FAQ_ITEMS: FAQItem[] = [
  {
    id: "faq-1",
    category: "General",
    question: "What is Verdant Academy and how does it work?",
    answer:
      "Verdant Academy is an online learning platform offering structured, practitioner-led courses across technology, design, data science, business, and creative craft. Browse any course freely as a guest, preview selected lessons, and learn at your own pace with lifetime access once enrolled.",
  },
  {
    id: "faq-2",
    category: "General",
    question: "Do I need an account to browse courses and instructor profiles?",
    answer:
      "No. Visitors can explore the full course catalog, filter by category, level, or duration, inspect detailed curriculum outlines, read verified student reviews, and view instructor profiles without signing in.",
  },
  {
    id: "faq-3",
    category: "Courses",
    question: "Are courses self-paced or cohort-based?",
    answer:
      "All courses on Verdant Academy are 100% self-paced with on-demand video lessons, downloadable project files, and structured checklists so you can learn on your own schedule.",
  },
  {
    id: "faq-4",
    category: "Courses",
    question: "Can I preview a course before purchasing?",
    answer:
      "Yes! Every course features free preview lessons marked with a Free Preview badge inside the curriculum outline, plus a course overview preview modal accessible from the course detail page.",
  },
  {
    id: "faq-5",
    category: "Courses",
    question: "How long do I retain access after enrolling?",
    answer:
      "Every enrollment includes lifetime access to all course videos, future curriculum updates added by the instructor, and downloadable reference templates.",
  },
  {
    id: "faq-6",
    category: "Payments",
    question: "Which payment methods are supported?",
    answer:
      "In the full platform experience, learners can complete checkout using major credit and debit cards, UPI, and promotional coupon codes. Currently, this frontend demonstration simulates cart and coupon interactions locally.",
  },
  {
    id: "faq-7",
    category: "Payments",
    question: "Are there free courses or discount coupons available?",
    answer:
      "Yes. You can filter the catalog by Free price to find complimentary courses immediately, and you can test promotional codes such as SAGE20 (20% off) or WELCOME10 (10% off) inside the cart preview drawer.",
  },
  {
    id: "faq-8",
    category: "Student Account",
    question: "Can I save courses to my wishlist before buying?",
    answer:
      "Yes. Click the heart icon or Add to Wishlist button on any course card or course detail page to save courses to your wishlist. Your wishlist persists locally in your browser.",
  },
  {
    id: "faq-9",
    category: "Student Account",
    question: "Can I watch lessons on mobile and tablet devices?",
    answer:
      "Yes. Every page and learning view is designed responsively for desktop, laptop, tablet, and mobile screens with clean readability and touch-friendly controls.",
  },
  {
    id: "faq-10",
    category: "Instructor Account",
    question: "How can I apply to become an instructor?",
    answer:
      "Click 'Become an Instructor' from the homepage or navigation menu to review teaching guidelines or reach out via our Contact page. Instructors undergo a quality review focused on curriculum clarity and practical depth.",
  },
  {
    id: "faq-11",
    category: "Instructor Account",
    question: "What tools do instructors get on the platform?",
    answer:
      "Approved instructors receive a dedicated workspace to structure multi-module curricula, upload course media, track student progress and engagement analytics, respond to reviews, and monitor earnings.",
  },
  {
    id: "faq-12",
    category: "Certificates",
    question: "Do I receive a certificate when I finish a course?",
    answer:
      "Yes. Paid and eligible courses issue a shareable, printable Certificate of Completion displaying your name, course title, instructor signature, completion date, and unique verification ID once 100% of lessons are marked complete.",
  },
  {
    id: "faq-13",
    category: "Certificates",
    question: "Can I add my certificate to LinkedIn or my resume?",
    answer:
      "Absolutely. Each certificate includes a structured layout suitable for PDF download, print, and professional portfolio sharing.",
  },
  {
    id: "faq-14",
    category: "Refunds",
    question: "What is your refund policy?",
    answer:
      "We offer a straightforward 14-day satisfaction guarantee on eligible paid course purchases, provided substantial completion thresholds have not been exceeded. Please review our Refund Policy page for full placeholder terms.",
  },
  {
    id: "faq-15",
    category: "Refunds",
    question: "How long does a refund request take to process?",
    answer:
      "Once reviewed and approved, refunds are typically initiated within 3 to 5 business days back to the original payment method.",
  },
];

