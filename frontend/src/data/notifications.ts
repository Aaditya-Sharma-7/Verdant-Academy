import type { AppNotification } from "@/types";

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: "notif-1",
    type: "Course Update",
    title: "New lesson added to Next.js App Router",
    message:
      "Verdant Academy published a downloadable checklist in Module 3: Auditing Bundle Size.",
    date: "2 hours ago",
    isRead: false,
    href: "/student/learning/crs-1",
  },
  {
    id: "notif-2",
    type: "Reminder",
    title: "Continue your weekly learning streak",
    message:
      "You are 1 lesson away from completing Section 2 of UI/UX Design Systems.",
    date: "5 hours ago",
    isRead: false,
    href: "/student/learning/crs-3",
  },
  {
    id: "notif-3",
    type: "Announcement",
    title: "Fall 2026 Curriculum Refresh Live",
    message:
      "All enrolled students automatically receive updated templates and React 19 notes.",
    date: "Yesterday",
    isRead: false,
    href: "/student/my-learning",
  },
  {
    id: "notif-4",
    type: "Purchase",
    title: "Enrollment confirmed: Applied AI Engineering",
    message:
      "Order ORD-2026-1042 is complete. You now have lifetime access to all 42 lessons.",
    date: "Oct 12, 2026",
    isRead: true,
    href: "/student/orders",
  },
  {
    id: "notif-5",
    type: "Course Update",
    title: "Instructor answered your Q&A question",
    message:
      "Course instructor replied to your question about Suspense skeleton layouts.",
    date: "Oct 10, 2026",
    isRead: true,
    href: "/student/learning/crs-1",
  },
  {
    id: "notif-6",
    type: "Purchase",
    title: "Enrollment confirmed: UI/UX Design Systems",
    message:
      "Order ORD-2026-1039 completed. Figma variable starter files are ready.",
    date: "Sep 25, 2026",
    isRead: true,
    href: "/student/orders",
  },
  {
    id: "notif-7",
    type: "Announcement",
    title: "Certificate ready for Deep Focus Systems",
    message:
      "Congratulations on completing 100% of Deep Focus & Sustainable Productivity Systems.",
    date: "Sep 14, 2026",
    isRead: true,
    href: "/student/certificates",
  },
  {
    id: "notif-8",
    type: "Reminder",
    title: "Weekly study goal check-in",
    message:
      "You logged 4.5 hours of focused study this week—keep up the steady pace.",
    date: "Sep 08, 2026",
    isRead: true,
    href: "/student/dashboard",
  },
  {
    id: "notif-9",
    type: "Course Update",
    title: "Updated downloadable resources in AI Engineering",
    message:
      "Course instructor added new JSON schema validation fixtures to Section 1.",
    date: "Sep 03, 2026",
    isRead: true,
    href: "/student/learning/crs-10",
  },
  {
    id: "notif-10",
    type: "Purchase",
    title: "Refund processed for Order ORD-2026-1018",
    message:
      "Your demo refund request for Organic Digital Marketing was marked as Refunded.",
    date: "Aug 16, 2026",
    isRead: true,
    href: "/student/orders",
  },
];

