export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BackendAdminOrderItem {
  course?: { _id?: string } | string;
  courseTitle?: string;
  title?: string;
  price?: number;
  thumbnail?: string;
}

export interface BackendAdminOrder {
  _id: string;
  orderNumber: string;
  student?: { name?: string; email?: string };
  items?: BackendAdminOrderItem[];
  subtotal?: number;
  totalAmount?: number;
  discountAmount?: number;
  paymentMethod?: string;
  paymentStatus?: string;
  orderStatus?: string;
  createdAt?: string;
}

export interface BackendUser {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "instructor" | "student";
  status: "active" | "suspended" | "deactivated";
  isEmailVerified?: boolean;
  headline?: string;
  avatar?: string;
  phone?: string;
  location?: string;
  bio?: string;
  website?: string;
  targetPreparation?: string;
  createdAt: string;
  activeSessionsCount?: number;
  totalCourses?: number;
  totalStudents?: number;
  totalEarnings?: number;
  totalSpent?: number;
  enrolledCoursesCount?: number;
  courses?: {
    id: string;
    title: string;
    slug?: string;
    thumbnail?: string;
    status?: string;
    startDate?: string;
    expiresAt?: string;
  }[];
  enrolledCourses?: {
    id: string;
    title: string;
    slug?: string;
    thumbnail?: string;
    enrolledAt?: string;
    startDate?: string;
    expiresAt?: string;
    status?: string;
    progressPercent?: number;
  }[];
  orders?: {
    id: string;
    orderNumber: string;
    totalAmount: number;
    paymentStatus: string;
    orderStatus: string;
    createdAt: string;
    items: { courseId: string; courseTitle: string; price: number }[];
  }[];
}

export interface FetchAdminUsersParams {
  page?: number;
  limit?: number;
  role?: string;
  status?: string;
  search?: string;
}

export interface FetchAdminUsersResponse {
  users: BackendUser[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AdminActivityLog {
  _id: string;
  adminId: {
    _id: string;
    name: string;
    email: string;
  };
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface FetchActivityLogsResponse {
  logs: AdminActivityLog[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

async function parseApiResponse<T>(res: Response): Promise<T> {
  let json: {
    success?: boolean;
    message?: string;
    errors?: string[];
    data?: T;
  } | null = null;

  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok) {
    const errorMsg =
      json?.message ||
      (json?.errors && json.errors[0]) ||
      `Request failed with status ${res.status}`;
    throw new Error(errorMsg);
  }

  return (json?.data !== undefined ? json.data : (json as unknown)) as T;
}

export async function fetchAdminUsers(
  params: FetchAdminUsersParams = {}
): Promise<FetchAdminUsersResponse> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.role && params.role !== "all") query.set("role", params.role);
  if (params.status && params.status !== "all") query.set("status", params.status.toLowerCase());
  if (params.search) query.set("search", params.search);

  const res = await fetch(`/api/v1/admin/users?${query.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const data = await parseApiResponse<
    { users?: BackendUser[]; pagination?: PaginationMeta; meta?: PaginationMeta } | BackendUser[]
  >(res);
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data?.users)
    ? data.users
    : [];

  return {
    users: rawList,
    pagination:
      (!Array.isArray(data) ? data?.pagination || data?.meta : undefined) || {
        total: rawList.length,
        page: params.page || 1,
        limit: params.limit || 10,
        totalPages: 1,
      },
  };
}

export async function fetchAdminOrders(
  params: { page?: number; limit?: number; search?: string; status?: string } = {}
): Promise<{ orders: BackendAdminOrder[]; pagination: PaginationMeta }> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);
  if (params.status && params.status !== "all") query.set("orderStatus", params.status);

  const res = await fetch(`/api/v1/orders?${query.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const data = await parseApiResponse<
    { orders?: BackendAdminOrder[]; pagination?: PaginationMeta; meta?: PaginationMeta } | BackendAdminOrder[]
  >(res);
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data?.orders)
    ? data.orders
    : [];

  return {
    orders: rawList,
    pagination:
      (!Array.isArray(data) ? data?.pagination || data?.meta : undefined) || {
        total: rawList.length,
        page: params.page || 1,
        limit: params.limit || 10,
        totalPages: 1,
      },
  };
}

export async function fetchAdminUserById(id: string): Promise<BackendUser> {
  const res = await fetch(`/api/v1/admin/users/${id}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const data = await parseApiResponse<{ user: BackendUser; activeSessionsCount?: number }>(res);
  return {
    ...data.user,
    activeSessionsCount: data.activeSessionsCount ?? data.user?.activeSessionsCount ?? 0,
  };
}

export async function updateAdminUser(
  id: string,
  payload: {
    name?: string;
    email?: string;
    phone?: string;
    targetPreparation?: string;
    location?: string;
    bio?: string;
    headline?: string;
    website?: string;
    status?: "active" | "suspended" | "deactivated";
    isEmailVerified?: boolean;
  }
): Promise<BackendUser> {
  const res = await fetch(`/api/v1/admin/users/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  const data = await parseApiResponse<{ user: BackendUser }>(res);
  return data.user;
}

export async function updateAdminUserStatus(
  id: string,
  status: "active" | "suspended" | "deactivated"
): Promise<BackendUser> {
  const res = await fetch(`/api/v1/admin/users/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ status }),
  });

  const data = await parseApiResponse<{ user: BackendUser }>(res);
  return data.user;
}

export async function revokeAdminUserSessions(
  id: string
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`/api/v1/admin/users/${id}/revoke-sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  return parseApiResponse<{ success: boolean; message: string }>(res);
}

export async function provisionInstructor(payload: {
  name: string;
  email: string;
  headline?: string;
}): Promise<BackendUser> {
  const res = await fetch(`/api/v1/admin/instructors`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  const data = await parseApiResponse<{ user: BackendUser }>(res);
  return data.user;
}

export async function fetchAdminActivityLogs(
  params: { page?: number; limit?: number } = {}
): Promise<FetchActivityLogsResponse> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const res = await fetch(`/api/v1/admin/activity-logs?${query.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const data = await parseApiResponse<{
    logs: AdminActivityLog[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }>(res);

  return {
    logs: Array.isArray(data?.logs) ? data.logs : [],
    pagination: data?.pagination || {
      total: data?.logs?.length || 0,
      page: params.page || 1,
      limit: params.limit || 10,
      totalPages: 1,
    },
  };
}

import type { AdminCourse, AdminCourseStatus, AdminCurriculumSection } from "@/types";

interface RawAdminLesson {
  id?: string;
  title?: string;
  duration?: string;
  isFreePreview?: boolean;
}

interface RawAdminSection {
  id?: string;
  title?: string;
  lessons?: RawAdminLesson[];
}

interface RawAdminCourse {
  id?: string;
  _id?: string;
  title?: string;
  slug?: string;
  category?: { name?: string } | string | null;
  categoryName?: string;
  instructor?: { name?: string; email?: string; avatar?: string } | null;
  level?: string;
  status?: string;
  curriculum?: RawAdminSection[];
  approvalMetadata?: {
    submittedAt?: string;
    rejectionReason?: string;
    feedback?: string;
  };
  createdAt?: string;
  updatedAt?: string;
  price?: number;
  originalPrice?: number;
  studentsCount?: number;
  rating?: number;
  reviewCount?: number;
  thumbnail?: string;
  description?: string;
  durationLabel?: string;
  durationHours?: number;
  lessonsCount?: number;
  startDate?: string;
  expiresAt?: string;
}

export function normalizeBackendAdminCourse(raw: RawAdminCourse): AdminCourse {
  const cat = typeof raw.category === "object" && raw.category !== null ? raw.category : {};
  const inst = typeof raw.instructor === "object" && raw.instructor !== null ? raw.instructor : {};

  const rawLevel = String(raw.level || "Beginner").toLowerCase();
  let level: "Beginner" | "Intermediate" | "Advanced" | "All Levels" = "Beginner";
  if (rawLevel === "intermediate") level = "Intermediate";
  else if (rawLevel === "advanced") level = "Advanced";
  else if (rawLevel === "all" || rawLevel === "all levels" || rawLevel === "all_levels") level = "All Levels";

  const rawStatus = String(raw.status || "draft").toLowerCase().replace(/\s+/g, "_");
  let status: AdminCourseStatus = "Draft";
  if (rawStatus === "published") status = "Published";
  else if (rawStatus === "rejected") status = "Rejected";
  else if (rawStatus === "expired") status = "Expired";
  else if (rawStatus === "pending_approval" || rawStatus === "pending") status = "Pending";

  const sections: AdminCurriculumSection[] = Array.isArray(raw.curriculum)
    ? raw.curriculum.map((sec) => ({
        id: String(sec.id || ""),
        title: String(sec.title || ""),
        lessons: Array.isArray(sec.lessons)
          ? sec.lessons.map((l) => ({
              id: String(l.id || ""),
              title: String(l.title || ""),
              duration: String(l.duration || "10m"),
              isPreview: Boolean(l.isFreePreview),
            }))
          : [],
      }))
    : [];

  const rawDate = raw.approvalMetadata?.submittedAt || raw.createdAt || raw.updatedAt;
  const submittedDate = rawDate
    ? new Date(rawDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "Recently";

  return {
    id: String(raw.id || raw._id || ""),
    title: String(raw.title || "Untitled Course"),
    slug: String(raw.slug || ""),
    instructorName: String(inst.name || "Instructor"),
    instructorEmail: String(inst.email || ""),
    instructorAvatar: String(inst.avatar || "/instructors/elena-vance.svg"),
    categoryName: String(cat.name || raw.categoryName || "General"),
    price: Number(raw.price || 0),
    originalPrice: Number(raw.originalPrice || raw.price || 0),
    studentsEnrolled: Number(raw.studentsCount || 0),
    rating: Number(raw.rating || 0),
    reviewCount: Number(raw.reviewCount || 0),
    status,
    thumbnail: String(raw.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg"),
    description: String(raw.description || ""),
    level,
    duration: String(raw.durationLabel || `${raw.durationHours || 10} hours`),
    sectionsCount: sections.length,
    lessonsCount: Number(raw.lessonsCount || sections.reduce((acc, s) => acc + s.lessons.length, 0)),
    sections,
    submittedDate,
    reviewFeedback: raw.approvalMetadata?.rejectionReason || raw.approvalMetadata?.feedback || "",
    startDate: typeof raw.startDate === "string" ? raw.startDate : undefined,
    expiresAt: typeof raw.expiresAt === "string" ? raw.expiresAt : undefined,
  };
}

export async function fetchAdminCourses(
  params: { status?: string; search?: string; page?: number; limit?: number } = {}
): Promise<{ courses: AdminCourse[]; pagination: PaginationMeta }> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);
  if (params.status && params.status !== "all") {
    const s = params.status.toLowerCase().replace(/\s+/g, "_");
    query.set("status", s === "pending" ? "pending_approval" : s);
  }

  const res = await fetch(`/api/v1/courses/admin/all?${query.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const data = await parseApiResponse<
    { items?: RawAdminCourse[]; pagination?: PaginationMeta } | RawAdminCourse[]
  >(res);
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
    ? data.items
    : [];

  return {
    courses: rawList.map(normalizeBackendAdminCourse),
    pagination:
      (!Array.isArray(data) ? data?.pagination : undefined) || {
        total: rawList.length,
        page: params.page || 1,
        limit: params.limit || 20,
        totalPages: 1,
      },
  };
}

export async function approveCourseAdmin(
  courseId: string,
  payload?: { startDate?: string; expiresAt?: string }
): Promise<Record<string, unknown>> {
  const res = await fetch(`/api/v1/courses/admin/${courseId}/approve`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: payload ? JSON.stringify(payload) : undefined,
  });

  return parseApiResponse<Record<string, unknown>>(res);
}

export async function updateCourseDatesAdmin(
  courseId: string,
  payload: { startDate?: string; expiresAt?: string }
): Promise<Record<string, unknown>> {
  const res = await fetch(`/api/v1/courses/admin/${courseId}/dates`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  return parseApiResponse<Record<string, unknown>>(res);
}

export async function rejectCourseAdmin(
  courseId: string,
  payload: { rejectionReason: string; feedback?: string }
): Promise<Record<string, unknown>> {
  const res = await fetch(`/api/v1/courses/admin/${courseId}/reject`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      rejectionReason: payload.rejectionReason,
      feedback: payload.feedback || payload.rejectionReason,
    }),
  });

  return parseApiResponse<Record<string, unknown>>(res);
}

export async function deleteCourseAdmin(courseId: string): Promise<Record<string, unknown>> {
  const res = await fetch(`/api/v1/courses/admin/${courseId}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  return parseApiResponse<Record<string, unknown>>(res);
}

import {
  fetchAdminInstructorApplications,
  approveInstructorApplicationApi,
  rejectInstructorApplicationApi,
} from "./instructorApplication.service";

export const adminService = {
  fetchAdminUsers,
  fetchAdminOrders,
  fetchAdminUserById,
  updateAdminUser,
  updateAdminUserStatus,
  revokeAdminUserSessions,
  provisionInstructor,
  fetchAdminActivityLogs,
  fetchAdminInstructorApplications,
  approveInstructorApplication: approveInstructorApplicationApi,
  rejectInstructorApplication: rejectInstructorApplicationApi,
  fetchAdminCourses,
  approveCourse: approveCourseAdmin,
  updateCourseDates: updateCourseDatesAdmin,
  rejectCourse: rejectCourseAdmin,
  deleteCourse: deleteCourseAdmin,
  normalizeBackendAdminCourse,
};

