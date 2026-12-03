import type { DemoRole } from "./auth.types";

export type AdminUserRole = DemoRole;
export type AdminUserStatus = "Active" | "Suspended";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminUserRole;
  avatar: string;
  joinedDate: string;
  status: AdminUserStatus;
  coursesCount?: number;
  totalSpent?: number;
  earnings?: number;
  rating?: number;
}

export interface AdminStudentEnrolledCourse {
  id: string;
  title: string;
  slug?: string;
  thumbnail?: string;
  enrolledAt?: string;
  startDate?: string;
  expiresAt?: string;
  status?: string;
  progressPercent?: number;
}

export interface AdminStudent {
  id: string;
  name: string;
  email: string;
  phone?: string;
  targetPreparation?: string;
  avatar: string;
  enrolledCoursesCount: number;
  totalSpent: number;
  registrationDate: string;
  status: AdminUserStatus;
  courses?: AdminStudentEnrolledCourse[];
}

export interface AdminInstructorCourseItem {
  id: string;
  title: string;
  slug?: string;
  thumbnail?: string;
  status?: string;
  startDate?: string;
  expiresAt?: string;
}

export interface AdminInstructor {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar: string;
  professionalTitle: string;
  totalCourses: number;
  totalStudents: number;
  totalEarnings: number;
  rating: number;
  status: AdminUserStatus;
  courses?: AdminInstructorCourseItem[];
}

export type ApplicationStatus = "Pending Review" | "Approved" | "Rejected";

export interface AdminInstructorApplication {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  professionalTitle: string;
  experience: string;
  skills: string[];
  shortBio: string;
  whyTeach: string;
  profileImageName?: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewNote?: string;
}

export type AdminCourseStatus = "Published" | "Draft" | "Pending" | "Pending Approval" | "Rejected" | "Expired";

export interface AdminCurriculumLesson {
  id: string;
  title: string;
  duration: string;
  isPreview: boolean;
}

export interface AdminCurriculumSection {
  id: string;
  title: string;
  lessons: AdminCurriculumLesson[];
}

export interface AdminCourse {
  id: string;
  title: string;
  slug: string;
  instructorName: string;
  instructorEmail: string;
  instructorAvatar: string;
  categoryName: string;
  price: number;
  originalPrice: number;
  studentsEnrolled: number;
  rating: number;
  reviewCount: number;
  status: AdminCourseStatus;
  thumbnail: string;
  description: string;
  level: "Beginner" | "Intermediate" | "Advanced" | "All Levels";
  duration: string;
  sectionsCount: number;
  lessonsCount: number;
  sections?: AdminCurriculumSection[];
  submittedDate: string;
  reviewFeedback?: string;
  startDate?: string;
  expiresAt?: string;
}

export interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  courseCount: number;
  status: "Active" | "Hidden";
  createdAt: string;
}

export type OrderPaymentStatus = "Completed" | "Pending" | "Refunded";
export type OrderFulfillmentStatus = "Completed" | "Processing" | "Cancelled";

export interface AdminOrderItem {
  courseId: string;
  title: string;
  price: number;
  thumbnail: string;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  studentName: string;
  studentEmail: string;
  studentAvatar: string;
  items: AdminOrderItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: OrderPaymentStatus;
  orderStatus: OrderFulfillmentStatus;
  createdAt: string;
}

export type PaymentTransactionStatus = "Success" | "Pending" | "Failed";

export interface AdminPaymentTransaction {
  id: string;
  transactionId: string;
  orderId: string;
  orderNumber: string;
  userName: string;
  userEmail: string;
  amount: number;
  paymentMethod: string;
  date: string;
  status: PaymentTransactionStatus;
  referenceNumber: string;
}

export type RefundStatus = "Pending" | "Approved" | "Rejected";

export interface AdminRefundRequest {
  id: string;
  refundNumber: string;
  orderId: string;
  orderNumber: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  amount: number;
  date: string;
  reason: string;
  status: RefundStatus;
  processedDate?: string;
  adminNote?: string;
}

export type CouponDiscountType = "Percentage" | "Fixed";
export type CouponStatus = "Active" | "Expired" | "Disabled";

export interface AdminCoupon {
  id: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minPurchase: number;
  expiryDate: string;
  usageLimit: number;
  usageCount: number;
  status: CouponStatus;
  createdAt: string;
}

export type AdminReviewStatus = "Published" | "Hidden";

export interface AdminReview {
  id: string;
  studentName: string;
  studentEmail: string;
  studentAvatar: string;
  courseId: string;
  courseTitle: string;
  rating: number;
  comment: string;
  date: string;
  status: AdminReviewStatus;
}

export type TicketPriority = "Low" | "Medium" | "High";
export type TicketStatus = "Open" | "In Progress" | "Closed";

export interface TicketMessage {
  id: string;
  sender: "user" | "admin";
  senderName: string;
  senderAvatar: string;
  text: string;
  timestamp: string;
}

export interface AdminSupportTicket {
  id: string;
  ticketNumber: string;
  userName: string;
  userEmail: string;
  userRole: DemoRole;
  subject: string;
  date: string;
  priority: TicketPriority;
  status: TicketStatus;
  messages: TicketMessage[];
  issueType?: "general" | "course";
  courseTitle?: string;
  instructorName?: string;
}

export type PayoutStatus = "Pending" | "Approved" | "Rejected" | "Paid";

export interface AdminPayoutRequest {
  id: string;
  payoutNumber: string;
  instructorName: string;
  instructorEmail: string;
  instructorAvatar: string;
  amount: number;
  requestDate: string;
  paymentMethod: string;
  accountDetails: string;
  status: PayoutStatus;
  processedDate?: string;
  note?: string;
}

export type BannerStatus = "Active" | "Inactive";

export interface AdminBanner {
  id: string;
  title: string;
  description: string;
  image: string;
  buttonText: string;
  buttonLink: string;
  status: BannerStatus;
  createdAt: string;
}

export type AnnouncementAudience = "All Users" | "Students Only" | "Instructors Only";
export type AnnouncementStatus = "Published" | "Draft";

export interface AdminAnnouncement {
  id: string;
  title: string;
  description: string;
  targetAudience: AnnouncementAudience;
  publishDate: string;
  status: AnnouncementStatus;
}

export interface AdminPlatformSettings {
  platformName: string;
  tagline: string;
  supportEmail: string;
  contactPhone: string;
  address: string;
  currency: string;
  defaultTimezone: string;
  courseApprovalRequired: boolean;
  allowInstructorRegistration: boolean;
  allowCourseReviews: boolean;
  maintenanceMode: boolean;
  emailNotifications: {
    newOrders: boolean;
    newApplications: boolean;
    newSubmissions: boolean;
    systemAlerts: boolean;
  };
}

export interface AdminRevenuePoint {
  month: string;
  revenue: number;
  payouts: number;
}

export interface AdminUserGrowthPoint {
  month: string;
  students: number;
  instructors: number;
}

export interface AdminEnrollmentPoint {
  category: string;
  enrollments: number;
}

export interface AdminSalesPoint {
  day: string;
  sales: number;
}

