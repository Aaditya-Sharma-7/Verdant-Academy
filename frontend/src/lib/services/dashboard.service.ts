/**
 * Dashboard & Communication API Service
 * Integrates frontend with backend Phase 10 REST endpoints
 */

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminDashboardData {
  stats: {
    totalRevenue: number;
    totalStudents: number;
    totalInstructors: number;
    totalCourses: number;
    totalOrders: number;
    totalEnrollments: number;
    pendingCourseApprovals: number;
    openTicketsCount: number;
    pendingApplications?: number;
  };
  revenueAnalytics?: Array<{ month: string; revenue: number; payouts: number }>;
  userGrowth?: Array<{ month: string; students: number; instructors: number }>;
  enrollmentsByCategory?: Array<{ category: string; enrollments: number }>;
  dailySales?: Array<{ day: string; sales: number }>;
  recentOrders: Array<{
    _id: string;
    orderNumber: string;
    student?: { _id: string; name: string; email: string };
    totalAmount: number;
    paymentStatus: string;
    items?: Array<{ title: string; price: number }>;
    createdAt: string;
  }>;
  pendingApprovalsList: Array<{
    _id: string;
    title: string;
    instructor?: { _id: string; name: string; email: string };
    price: number;
    status: string;
  }>;
  recentActivity: Array<{
    _id: string;
    action: string;
    actor?: { name: string; role: string };
    details?: string;
    createdAt: string;
  }>;
}

export interface InstructorDashboardData {
  stats: {
    totalCourses: number;
    publishedCount: number;
    draftCount: number;
    pendingApprovalCount: number;
    totalStudents: number;
    totalEnrollments?: number;
    avgRating: number | null;
    totalReviews: number;
    totalEarnings: number;
    revenueTrend?: string | null;
    studentsTrend?: string | null;
  };
  series: Array<{
    label: string;
    revenue: number;
    enrollments: number;
  }>;
  coursePerformance: Array<{
    name: string;
    students: number;
  }>;
  popularCourses: Array<{
    id: string;
    title: string;
    slug: string;
    thumbnail?: string;
    price: number;
    studentsCount: number;
    rating: number;
    revenue: number;
  }>;
  recentEnrollments: Array<{
    _id: string;
    student?: { _id: string; name: string; email: string };
    course?: { _id: string; title: string; slug: string };
    enrolledAt: string;
    status: string;
  }>;
  recentReviews: Array<{
    _id: string;
    rating: number;
    comment: string;
    student?: { name: string; avatar?: string };
    course?: { title: string };
    createdAt: string;
  }>;
  courses: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    price: number;
    studentsCount: number;
    rating: number;
    reviewCount: number;
  }>;
}

export interface InstructorAnalyticsData {
  stats: {
    periodRevenue: number;
    totalStudents: number;
    totalEnrollments: number;
    completionRate: number | null;
    avgRating: number | null;
    totalReviews: number;
    totalCourses: number;
    publishedCount: number;
  };
  series: Array<{
    label: string;
    revenue: number;
    enrollments: number;
  }>;
  coursePerformance: Array<{
    name: string;
    students: number;
  }>;
  range: string;
}

export interface StudentDashboardData {
  stats: {
    enrolledCount: number;
    activeCount: number;
    completedCount: number;
    certificatesCount: number;
    unreadNotificationsCount: number;
  };
  courses: Array<{
    enrollmentId: string;
    course: {
      _id: string;
      title: string;
      slug: string;
      thumbnail?: string;
      level?: string;
      duration?: string;
      price?: number;
      instructor?: { name: string };
      startDate?: string;
      expiresAt?: string;
    };
    status: string;
    percent: number;
    enrolledAt: string;
    expiresAt?: string;
    completedAt?: string;
  }>;
  recentOrders: Array<{
    _id: string;
    orderNumber: string;
    totalAmount: number;
    paymentStatus: string;
    createdAt: string;
  }>;
}

export interface NotificationItem {
  _id: string;
  id?: string;
  recipient: string;
  title: string;
  message: string;
  type: string;
  href?: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface AnnouncementItem {
  _id: string;
  id?: string;
  title: string;
  content: string;
  targetAudience: string;
  priority: string;
  status: string;
  author?: { _id: string; name: string; email: string };
  pinned?: boolean;
  publishDate?: string;
  expiresAt?: string;
  createdAt: string;
}

export interface BannerItem {
  _id: string;
  id?: string;
  title: string;
  description: string;
  image: string;
  buttonText: string;
  buttonLink: string;
  status: "Active" | "Inactive" | string;
  priority: number;
  createdAt: string;
}

export interface SupportTicketMessage {
  _id?: string;
  sender: string;
  senderName: string;
  text: string;
  timestamp: string;
}

export interface SupportTicketItem {
  _id: string;
  id?: string;
  ticketNumber: string;
  user: string | { _id: string; name: string; email: string; role: string };
  userName?: string;
  userEmail?: string;
  userRole?: string;
  subject: string;
  priority: "Low" | "Medium" | "High" | "Urgent" | string;
  status: "Open" | "In Progress" | "Resolved" | "Closed" | string;
  category: string;
  messages: SupportTicketMessage[];
  createdAt: string;
  updatedAt: string;
  issueType?: "general" | "course";
  course?: string | { _id: string; title: string; slug?: string };
  courseId?: string;
  courseTitle?: string;
  instructor?: string | { _id: string; name: string; email: string };
  instructorName?: string;
}

/* ============================================================
 * Dashboard Service
 * ============================================================ */

export async function fetchAdminDashboardStats(): Promise<AdminDashboardData> {
  const res = await fetch("/api/v1/dashboard/admin", {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch admin dashboard stats");
  const json: ApiResponse<AdminDashboardData> = await res.json();
  return json.data;
}

export async function fetchInstructorDashboardStats(range: string = "6m"): Promise<InstructorDashboardData> {
  const res = await fetch(`/api/v1/dashboard/instructor?range=${encodeURIComponent(range)}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch instructor dashboard stats");
  const json: ApiResponse<InstructorDashboardData> = await res.json();
  return json.data;
}

export async function fetchInstructorAnalytics(range: string = "30d"): Promise<InstructorAnalyticsData> {
  const res = await fetch(`/api/v1/dashboard/instructor/analytics?range=${encodeURIComponent(range)}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch instructor analytics");
  const json: ApiResponse<InstructorAnalyticsData> = await res.json();
  return json.data;
}

export async function fetchStudentDashboardStats(): Promise<StudentDashboardData> {
  const res = await fetch("/api/v1/dashboard/student", {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch student dashboard stats");
  const json: ApiResponse<StudentDashboardData> = await res.json();
  return json.data;
}

export const dashboardService = {
  getAdminDashboard: fetchAdminDashboardStats,
  getInstructorDashboard: fetchInstructorDashboardStats,
  getInstructorAnalytics: fetchInstructorAnalytics,
  getStudentDashboard: fetchStudentDashboardStats,
};

/* ============================================================
 * Notifications Service
 * ============================================================ */

export async function fetchUserNotifications(params?: {
  isRead?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ notifications: NotificationItem[]; unreadCount: number; pagination: PaginationMeta }> {
  const searchParams = new URLSearchParams();
  if (params?.isRead !== undefined) searchParams.set("isRead", String(params.isRead));
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";

  const res = await fetch(`/api/v1/notifications${query}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch notifications");
  const json: ApiResponse<{ notifications: NotificationItem[]; unreadCount: number; pagination: PaginationMeta }> =
    await res.json();
  return json.data;
}

export async function fetchUnreadNotificationCount(): Promise<{ unreadCount: number }> {
  const res = await fetch("/api/v1/notifications/unread-count", {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch unread notification count");
  const json: ApiResponse<{ unreadCount: number }> = await res.json();
  return json.data;
}

export async function markNotificationAsRead(id: string): Promise<NotificationItem> {
  const res = await fetch(`/api/v1/notifications/${id}/read`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to mark notification as read");
  const json: ApiResponse<NotificationItem> = await res.json();
  return json.data;
}

export async function markAllNotificationsAsRead(): Promise<{ modifiedCount: number }> {
  const res = await fetch("/api/v1/notifications/read-all", {
    method: "PATCH",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to mark all notifications as read");
  const json: ApiResponse<{ modifiedCount: number }> = await res.json();
  return json.data;
}

export async function deleteNotification(id: string): Promise<void> {
  const res = await fetch(`/api/v1/notifications/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to delete notification");
}

export async function clearAllNotifications(): Promise<void> {
  const res = await fetch("/api/v1/notifications", {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to clear notifications");
}

export const notificationService = {
  getNotifications: fetchUserNotifications,
  getUnreadCount: fetchUnreadNotificationCount,
  markAsRead: markNotificationAsRead,
  markAllAsRead: markAllNotificationsAsRead,
  deleteNotification,
  clearAll: clearAllNotifications,
};

/* ============================================================
 * Announcements Service
 * ============================================================ */

export async function fetchPublicAnnouncements(params?: {
  targetRole?: string;
  page?: number;
  limit?: number;
}): Promise<{ announcements: AnnouncementItem[]; pagination: PaginationMeta }> {
  const searchParams = new URLSearchParams();
  if (params?.targetRole) searchParams.set("targetRole", params.targetRole);
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";

  const res = await fetch(`/api/v1/announcements${query}`, {
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch announcements");
  const json: ApiResponse<{ announcements: AnnouncementItem[]; pagination: PaginationMeta }> = await res.json();
  return json.data;
}

export async function fetchAdminAnnouncements(params?: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ announcements: AnnouncementItem[]; pagination: PaginationMeta }> {
  const searchParams = new URLSearchParams();
  if (params?.status && params.status !== "all") searchParams.set("status", params.status);
  if (params?.search) searchParams.set("search", params.search);
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";

  const res = await fetch(`/api/v1/announcements/admin/all${query}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch admin announcements");
  const json: ApiResponse<{ announcements: AnnouncementItem[]; pagination: PaginationMeta }> = await res.json();
  return json.data;
}

export async function createAnnouncement(data: {
  title: string;
  content: string;
  targetAudience?: string;
  priority?: string;
  status?: string;
  expiresAt?: string;
}): Promise<AnnouncementItem> {
  const res = await fetch("/api/v1/announcements", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create announcement");
  const json: ApiResponse<AnnouncementItem> = await res.json();
  return json.data;
}

export async function updateAnnouncement(
  id: string,
  data: Partial<AnnouncementItem>
): Promise<AnnouncementItem> {
  const res = await fetch(`/api/v1/announcements/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update announcement");
  const json: ApiResponse<AnnouncementItem> = await res.json();
  return json.data;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const res = await fetch(`/api/v1/announcements/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to delete announcement");
}

export const announcementService = {
  getPublicAnnouncements: fetchPublicAnnouncements,
  getAdminAnnouncements: fetchAdminAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};

/* ============================================================
 * Banners Service
 * ============================================================ */

export async function fetchPublicBanners(params?: { limit?: number }): Promise<BannerItem[]> {
  const query = params?.limit ? `?limit=${params.limit}` : "";
  const res = await fetch(`/api/v1/banners${query}`, {
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch active banners");
  const json: ApiResponse<BannerItem[]> = await res.json();
  return json.data;
}

export async function fetchAdminBanners(params?: { limit?: number }): Promise<BannerItem[]> {
  const query = params?.limit ? `?limit=${params.limit}` : "";
  const res = await fetch(`/api/v1/banners/admin/all${query}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch admin banners");
  const json: ApiResponse<BannerItem[]> = await res.json();
  return json.data;
}

export async function createBanner(data: {
  title: string;
  description?: string;
  image?: string;
  buttonText?: string;
  buttonLink?: string;
  status?: string;
  priority?: number;
}): Promise<BannerItem> {
  const res = await fetch("/api/v1/banners", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create banner");
  const json: ApiResponse<BannerItem> = await res.json();
  return json.data;
}

export async function updateBanner(id: string, data: Partial<BannerItem>): Promise<BannerItem> {
  const res = await fetch(`/api/v1/banners/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update banner");
  const json: ApiResponse<BannerItem> = await res.json();
  return json.data;
}

export async function toggleBannerStatus(id: string): Promise<BannerItem> {
  const res = await fetch(`/api/v1/banners/${id}/status`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to toggle banner status");
  const json: ApiResponse<BannerItem> = await res.json();
  return json.data;
}

export async function deleteBanner(id: string): Promise<void> {
  const res = await fetch(`/api/v1/banners/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to delete banner");
}

export const bannerService = {
  getPublicBanners: fetchPublicBanners,
  getAdminBanners: fetchAdminBanners,
  createBanner,
  updateBanner,
  toggleBannerStatus,
  deleteBanner,
};

/* ============================================================
 * Support Tickets Service
 * ============================================================ */

export async function createSupportTicket(data: {
  subject: string;
  message: string;
  priority?: string;
  category?: string;
  issueType?: "general" | "course";
  courseId?: string;
  courseTitle?: string;
}): Promise<SupportTicketItem> {
  const res = await fetch("/api/v1/support/tickets", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create support ticket");
  const json: ApiResponse<SupportTicketItem> = await res.json();
  return json.data;
}

export async function fetchMySupportTickets(params?: {
  limit?: number;
}): Promise<SupportTicketItem[]> {
  const query = params?.limit ? `?limit=${params.limit}` : "";
  const res = await fetch(`/api/v1/support/tickets/my-tickets${query}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch support tickets");
  const json: ApiResponse<SupportTicketItem[]> = await res.json();
  return json.data;
}

export async function fetchTicketById(id: string): Promise<SupportTicketItem> {
  const res = await fetch(`/api/v1/support/tickets/${id}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch support ticket details");
  const json: ApiResponse<SupportTicketItem> = await res.json();
  return json.data;
}

export async function addTicketMessage(id: string, message: string): Promise<SupportTicketItem> {
  const res = await fetch(`/api/v1/support/tickets/${id}/messages`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error("Failed to send message reply");
  const json: ApiResponse<SupportTicketItem> = await res.json();
  return json.data;
}

export async function fetchAdminSupportTickets(params?: {
  status?: string;
  priority?: string;
  category?: string;
  page?: number;
  limit?: number;
}): Promise<{ tickets: SupportTicketItem[]; pagination: PaginationMeta }> {
  const searchParams = new URLSearchParams();
  if (params?.status && params.status !== "all") searchParams.set("status", params.status);
  if (params?.priority && params.priority !== "all") searchParams.set("priority", params.priority);
  if (params?.category && params.category !== "all") searchParams.set("category", params.category);
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";

  const res = await fetch(`/api/v1/support/tickets${query}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to fetch admin support tickets");
  const json: ApiResponse<{ tickets: SupportTicketItem[]; pagination: PaginationMeta }> = await res.json();
  return json.data;
}

export async function updateSupportTicketStatus(
  id: string,
  status: string
): Promise<SupportTicketItem> {
  const res = await fetch(`/api/v1/support/tickets/${id}/status`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update support ticket status");
  const json: ApiResponse<SupportTicketItem> = await res.json();
  return json.data;
}

export const supportService = {
  createTicket: createSupportTicket,
  getMyTickets: fetchMySupportTickets,
  getTicketById: fetchTicketById,
  addReply: addTicketMessage,
  getAdminTickets: fetchAdminSupportTickets,
  updateStatus: updateSupportTicketStatus,
};
