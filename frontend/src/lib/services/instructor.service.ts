import {
  INSTRUCTORS,
  getInstructorBySlug as findInstructorBySlug,
} from "@/data/instructors";
import type { Instructor } from "@/types";

export function getAllInstructors(): Instructor[] {
  return INSTRUCTORS;
}

export function getTopInstructors(limit = 4): Instructor[] {
  return INSTRUCTORS.filter((inst) => inst.isTopInstructor).slice(0, limit);
}

export function getInstructorBySlug(slug: string): Instructor | undefined {
  return findInstructorBySlug(slug);
}

export interface InstructorStudentItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  targetPreparation?: string;
  avatar: string;
  courseId: string;
  courseTitle: string;
  enrollmentDate: string;
  courseStartDate?: string;
  expiresAt?: string;
  progress: number;
  status: "Active" | "Completed" | "Cancelled";
}

export interface InstructorStudentsResponse {
  students: InstructorStudentItem[];
  courses: { id: string; title: string; slug: string }[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface InstructorEarningsStats {
  totalEarnings: number;
  availableBalance: number;
  pendingBalance: number;
  totalWithdrawn: number;
}

export interface InstructorTransactionItem {
  id: string;
  courseTitle: string;
  studentName: string;
  amount: number;
  date: string;
  status: "Cleared" | "Pending";
}

export interface InstructorEarningsResponse {
  stats: InstructorEarningsStats;
  transactions: InstructorTransactionItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface InstructorPayoutItem {
  id: string;
  amount: number;
  requestDate: string;
  method: string;
  status: "Pending" | "Approved" | "Paid" | "Rejected";
}

export interface InstructorPayoutsResponse {
  availableBalance: number;
  payouts: InstructorPayoutItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface InstructorReviewItem {
  id: string;
  courseId: string;
  courseTitle: string;
  studentName: string;
  studentAvatar: string;
  rating: number;
  comment: string;
  date: string;
  reply: string | null;
  repliedAt: string | null;
}

export interface InstructorReviewsResponse {
  reviews: InstructorReviewItem[];
  courses: { id: string; title: string }[];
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

export const instructorService = {
  async getInstructorStudents(params: {
    search?: string;
    courseId?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<InstructorStudentsResponse> {
    const q = new URLSearchParams();
    if (params.search) q.set("search", params.search);
    if (params.courseId && params.courseId !== "all") q.set("courseId", params.courseId);
    if (params.status && params.status !== "all") q.set("status", params.status);
    if (params.page) q.set("page", String(params.page));
    if (params.limit) q.set("limit", String(params.limit));

    const res = await fetch(`/api/v1/enrollments/instructor/students?${q.toString()}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return parseApiResponse<InstructorStudentsResponse>(res);
  },

  async getInstructorEarnings(params: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<InstructorEarningsResponse> {
    const q = new URLSearchParams();
    if (params.search) q.set("search", params.search);
    if (params.status && params.status !== "all") q.set("status", params.status);
    if (params.page) q.set("page", String(params.page));
    if (params.limit) q.set("limit", String(params.limit));

    const res = await fetch(`/api/v1/orders/instructor/earnings?${q.toString()}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return parseApiResponse<InstructorEarningsResponse>(res);
  },

  async getInstructorPayouts(params: {
    page?: number;
    limit?: number;
  } = {}): Promise<InstructorPayoutsResponse> {
    const q = new URLSearchParams();
    if (params.page) q.set("page", String(params.page));
    if (params.limit) q.set("limit", String(params.limit));

    const res = await fetch(`/api/v1/orders/instructor/payouts?${q.toString()}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return parseApiResponse<InstructorPayoutsResponse>(res);
  },

  async requestPayout(
    amount: number,
    method = "Direct Bank Transfer",
    accountDetails = ""
  ): Promise<InstructorPayoutItem> {
    const res = await fetch("/api/v1/orders/instructor/payouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ amount, method, accountDetails }),
    });

    return parseApiResponse<InstructorPayoutItem>(res);
  },

  async getInstructorReviews(params: {
    search?: string;
    courseId?: string;
    replyFilter?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<InstructorReviewsResponse> {
    const q = new URLSearchParams();
    if (params.search) q.set("search", params.search);
    if (params.courseId && params.courseId !== "all") q.set("courseId", params.courseId);
    if (params.replyFilter && params.replyFilter !== "all") q.set("replyFilter", params.replyFilter);
    if (params.page) q.set("page", String(params.page));
    if (params.limit) q.set("limit", String(params.limit));

    const res = await fetch(`/api/v1/reviews/instructor/reviews?${q.toString()}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return parseApiResponse<InstructorReviewsResponse>(res);
  },

  async replyToReview(
    reviewId: string,
    text: string
  ): Promise<{ id: string; reply: string; repliedAt: string }> {
    const res = await fetch(`/api/v1/reviews/instructor/reviews/${reviewId}/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ text }),
    });

    return parseApiResponse<{ id: string; reply: string; repliedAt: string }>(res);
  },

  async getInstructorCourses(params: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{
    items: Record<string, unknown>[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const q = new URLSearchParams();
    if (params.search) q.set("search", params.search);
    if (params.status && params.status !== "all") q.set("status", params.status);
    if (params.page) q.set("page", String(params.page));
    if (params.limit) q.set("limit", String(params.limit));

    const res = await fetch(`/api/v1/courses/instructor/my-courses?${q.toString()}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    const rawData = await parseApiResponse<
      { items?: Record<string, unknown>[]; pagination?: { total: number; page: number; limit: number; totalPages: number } } | Record<string, unknown>[]
    >(res);
    const items = Array.isArray(rawData)
      ? rawData
      : Array.isArray(rawData?.items)
      ? rawData.items
      : [];
    return {
      items,
      pagination:
        (!Array.isArray(rawData) ? rawData?.pagination : undefined) || {
          total: items.length,
          page: params.page || 1,
          limit: params.limit || 20,
          totalPages: 1,
        },
    };
  },

  async createCourse(data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const res = await fetch("/api/v1/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });

    return parseApiResponse<Record<string, unknown>>(res);
  },

  async updateCourse(courseId: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const res = await fetch(`/api/v1/courses/instructor/${courseId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });

    return parseApiResponse<Record<string, unknown>>(res);
  },

  async submitCourseForApproval(courseId: string): Promise<Record<string, unknown>> {
    const res = await fetch(`/api/v1/courses/instructor/${courseId}/submit`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return parseApiResponse<Record<string, unknown>>(res);
  },

  async deleteCourse(courseId: string): Promise<{ message: string }> {
    const res = await fetch(`/api/v1/courses/instructor/${courseId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return parseApiResponse<{ message: string }>(res);
  },

  async getCourseById(courseId: string): Promise<Record<string, unknown>> {
    const res = await fetch(`/api/v1/courses/instructor/${courseId}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    return parseApiResponse<Record<string, unknown>>(res);
  },
};
