import type { AdminInstructorApplication } from "@/types";
import type { BecomeInstructorFormValues } from "@/validations";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  errors?: string[];
}

async function parseResponse<T>(res: Response): Promise<{ data: T; meta?: ApiResponse<T>["meta"] }> {
  let json: ApiResponse<T> | null = null;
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

  return {
    data: json?.data as T,
    meta: json?.meta,
  };
}

/**
 * Submit an instructor application (Public / Student)
 * POST /api/v1/instructor-applications
 */
export async function submitInstructorApplicationApi(
  values: BecomeInstructorFormValues,
  profileImageName?: string
): Promise<AdminInstructorApplication> {
  const res = await fetch("/api/v1/instructor-applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      professionalTitle: values.professionalTitle.trim(),
      experience: values.experience.trim(),
      skills: values.skills,
      shortBio: values.shortBio.trim(),
      whyTeach: values.whyTeach.trim(),
      profileImageName,
    }),
  });

  const { data } = await parseResponse<AdminInstructorApplication>(res);
  return data;
}

/**
 * Fetch all instructor applications (Admin)
 * GET /api/v1/admin/instructor-applications
 */
export async function fetchAdminInstructorApplications(params?: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{
  applications: AdminInstructorApplication[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}> {
  const query = new URLSearchParams();
  if (params?.status && params.status !== "all") query.set("status", params.status);
  if (params?.search) query.set("search", params.search);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));

  const qs = query.toString();
  const url = `/api/v1/admin/instructor-applications${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const { data, meta } = await parseResponse<AdminInstructorApplication[]>(res);
  return {
    applications: Array.isArray(data) ? data : [],
    pagination: meta || {
      total: Array.isArray(data) ? data.length : 0,
      page: params?.page || 1,
      limit: params?.limit || 10,
      totalPages: 1,
    },
  };
}

/**
 * Approve an instructor application (Admin)
 * PATCH /api/v1/admin/instructor-applications/:id/approve
 */
export async function approveInstructorApplicationApi(
  id: string,
  payload?: string | { password?: string; confirmPassword?: string; note?: string }
): Promise<{
  application: AdminInstructorApplication;
  user: { _id?: string; id?: string; name?: string; email?: string; role?: string } | null;
}> {
  const body =
    typeof payload === "string"
      ? { note: payload }
      : {
          note: payload?.note || "",
          password: payload?.password,
          confirmPassword: payload?.confirmPassword,
        };

  const res = await fetch(`/api/v1/admin/instructor-applications/${id}/approve`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  const { data } = await parseResponse<{
    application: AdminInstructorApplication;
    user: { _id?: string; id?: string; name?: string; email?: string; role?: string } | null;
  }>(res);
  return data;
}

/**
 * Reject an instructor application (Admin)
 * PATCH /api/v1/admin/instructor-applications/:id/reject
 */
export async function rejectInstructorApplicationApi(
  id: string,
  note?: string
): Promise<AdminInstructorApplication> {
  const res = await fetch(`/api/v1/admin/instructor-applications/${id}/reject`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ note: note || "" }),
  });

  const { data } = await parseResponse<AdminInstructorApplication>(res);
  return data;
}

export const instructorApplicationService = {
  submitApplication: submitInstructorApplicationApi,
  fetchApplications: fetchAdminInstructorApplications,
  approveApplication: approveInstructorApplicationApi,
  rejectApplication: rejectInstructorApplicationApi,
};

