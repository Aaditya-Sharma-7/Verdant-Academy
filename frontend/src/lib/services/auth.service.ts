import type {
  DemoRole,
  DemoUser,
  InstructorApplicationRecord,
  StoredAccount,
  UserRole,
} from "@/types";
import type { BecomeInstructorFormValues } from "@/validations";

export const SESSION_COOKIE_NAME = "verdant_session";
export const CLIENT_SESSION_COOKIE_NAME = "verdant_client_session";

/**
 * Normalizes backend user payload into standard frontend DemoUser / AuthUser
 */
export function normalizeBackendUser(rawUser: Record<string, unknown>): DemoUser {
  const role = (rawUser.role as UserRole) || "student";
  const defaultAvatar =
    role === "admin"
      ? "/instructors/claire-dubois.svg"
      : role === "instructor"
        ? "/instructors/elena-vance.svg"
        : "/students/student-1.svg";

  const id = String(rawUser._id || rawUser.id || "");
  const isEmailVerified = Boolean(
    rawUser.isEmailVerified ?? rawUser.emailVerified ?? false
  );

  return {
    id,
    _id: id,
    name: String(rawUser.name || ""),
    email: String(rawUser.email || ""),
    role,
    avatar: String(rawUser.avatar || defaultAvatar),
    emailVerified: isEmailVerified,
    status: (rawUser.status as string) || "active",
    mustChangePassword: Boolean(rawUser.mustChangePassword),
    headline: typeof rawUser.headline === "string" ? rawUser.headline : "",
    bio: typeof rawUser.bio === "string" ? rawUser.bio : "",
    phone: typeof rawUser.phone === "string" ? rawUser.phone : "",
    location: typeof rawUser.location === "string" ? rawUser.location : "",
    country: typeof rawUser.country === "string" ? rawUser.country : "",
    targetPreparation: typeof rawUser.targetPreparation === "string" ? rawUser.targetPreparation : "",
    website: typeof rawUser.website === "string" ? rawUser.website : "",
    createdAt: typeof rawUser.createdAt === "string" ? rawUser.createdAt : undefined,
    updatedAt: typeof rawUser.updatedAt === "string" ? rawUser.updatedAt : undefined,
  };
}

/**
 * Stores non-sensitive routing metadata in a companion client cookie.
 * NOTE: The actual authentication token is an opaque HttpOnly cookie managed by Express.
 * No sensitive secrets or tokens are stored here or in localStorage.
 */
export function setClientSessionCookie(user: DemoUser) {
  if (typeof document === "undefined") return;
  const payload = {
    userId: user.id || user._id,
    email: user.email,
    role: user.role,
    name: user.name,
    emailVerified: Boolean(user.emailVerified),
    mustChangePassword: Boolean(user.mustChangePassword),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const serialized = encodeURIComponent(JSON.stringify(payload));
  const maxAge = 7 * 24 * 60 * 60; // 7 days
  document.cookie = `${CLIENT_SESSION_COOKIE_NAME}=${serialized}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function clearClientSessionCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${CLIENT_SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

export const setSessionCookie = setClientSessionCookie;
export const clearSessionCookie = clearClientSessionCookie;

/**
 * Generic API response parser and error extractor
 */
async function parseApiResponse<T = unknown>(res: Response): Promise<T> {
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

/**
 * Sign in user via real backend API
 * POST /api/v1/auth/login
 */
export async function loginApi(options: {
  email: string;
  password: string;
  expectedRole?: UserRole;
}): Promise<{
  user: DemoUser;
  mustChangePassword: boolean;
  requiresEmailVerification: boolean;
}> {
  const res = await fetch("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      email: options.email.trim(),
      password: options.password,
      expectedRole: options.expectedRole,
    }),
  });

  const data = await parseApiResponse<{
    user: Record<string, unknown>;
    mustChangePassword: boolean;
    requiresEmailVerification?: boolean;
  }>(res);

  const user = normalizeBackendUser(data.user);
  const mustChangePassword = Boolean(data.mustChangePassword ?? user.mustChangePassword);
  const requiresEmailVerification = Boolean(
    data.requiresEmailVerification ?? (!user.emailVerified && user.role === "student")
  );
  user.mustChangePassword = mustChangePassword;

  setClientSessionCookie(user);
  return { user, mustChangePassword, requiresEmailVerification };
}

/**
 * Register student account via real backend API
 * POST /api/v1/auth/register
 */
export async function registerStudentApi(options: {
  name: string;
  email: string;
  password?: string;
  country?: string;
}): Promise<{
  user: DemoUser;
  mustChangePassword: boolean;
  requiresEmailVerification: boolean;
}> {
  const res = await fetch("/api/v1/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      name: options.name.trim(),
      email: options.email.trim(),
      password: options.password,
      country: options.country?.trim().toUpperCase(),
    }),
  });

  const data = await parseApiResponse<{
    user: Record<string, unknown>;
    mustChangePassword: boolean;
    requiresEmailVerification?: boolean;
  }>(res);

  const user = normalizeBackendUser(data.user);
  const requiresEmailVerification = Boolean(
    data.requiresEmailVerification ?? true
  );
  setClientSessionCookie(user);
  return { user, mustChangePassword: false, requiresEmailVerification };
}

/**
 * Verify user email address with single-use cryptographic token
 * POST /api/v1/auth/verify-email
 */
export async function verifyEmailApi(token: string): Promise<{
  message: string;
  user?: DemoUser;
}> {
  const res = await fetch("/api/v1/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ token: token.trim() }),
  });

  const data = await parseApiResponse<{
    message?: string;
    user?: Record<string, unknown>;
  }>(res);

  const normalizedUser = data?.user ? normalizeBackendUser(data.user) : undefined;
  if (normalizedUser) {
    setClientSessionCookie(normalizedUser);
  }

  return {
    message: data?.message || "Email verified successfully.",
    user: normalizedUser,
  };
}

/**
 * Resend email verification link to an unverified student
 * POST /api/v1/auth/resend-verification
 */
export async function resendVerificationApi(email: string): Promise<{
  message: string;
}> {
  const res = await fetch("/api/v1/auth/resend-verification", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });

  return parseApiResponse<{ message: string }>(res);
}

/**
 * Retrieve current authenticated session and user from real backend API
 * GET /api/v1/auth/me
 */
export async function getMeApi(): Promise<{
  user: DemoUser;
  mustChangePassword: boolean;
} | null> {
  try {
    const res = await fetch("/api/v1/auth/me", {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    if (res.status === 401 || res.status === 403) {
      clearClientSessionCookie();
      return null;
    }

    const data = await parseApiResponse<{
      user: Record<string, unknown>;
      mustChangePassword: boolean;
    }>(res);

    if (!data?.user) {
      clearClientSessionCookie();
      return null;
    }

    const user = normalizeBackendUser(data.user);
    const mustChangePassword = Boolean(
      data.mustChangePassword ?? user.mustChangePassword
    );
    user.mustChangePassword = mustChangePassword;

    setClientSessionCookie(user);
    return { user, mustChangePassword };
  } catch {
    return null;
  }
}

/**
 * Update authenticated user profile on backend
 * PATCH /api/v1/auth/profile
 */
export async function updateProfileApi(payload: {
  name?: string;
  phone?: string;
  targetPreparation?: string;
  headline?: string;
  bio?: string;
  location?: string;
  website?: string;
  avatar?: string;
  socialLinks?: Record<string, string>;
}): Promise<{ user: DemoUser }> {
  const res = await fetch("/api/v1/auth/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  const data = await parseApiResponse<{ user: Record<string, unknown> }>(res);
  const normalized = normalizeBackendUser(data.user);
  setClientSessionCookie(normalized);
  return { user: normalized };
}

/**
 * Log out and invalidate session on server-side
 * POST /api/v1/auth/logout
 */
export async function logoutApi(): Promise<void> {
  try {
    await fetch("/api/v1/auth/logout", {
      method: "POST",
      credentials: "include",
    });
  } finally {
    clearClientSessionCookie();
  }
}

/**
 * Change authenticated user password
 * POST /api/v1/auth/change-password
 */
export async function changePasswordApi(options: {
  currentPassword: string;
  newPassword: string;
  confirmPassword?: string;
}): Promise<void> {
  const res = await fetch("/api/v1/auth/change-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      currentPassword: options.currentPassword,
      newPassword: options.newPassword,
      confirmPassword: options.confirmPassword || options.newPassword,
    }),
  });

  await parseApiResponse(res);
}

/**
 * Request password reset
 * POST /api/v1/auth/forgot-password
 */
export async function forgotPasswordApi(
  email: string
): Promise<{ message: string; resetToken?: string }> {
  const res = await fetch("/api/v1/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim() }),
  });

  return parseApiResponse<{ message: string; resetToken?: string }>(res);
}

/**
 * Reset password using token
 * POST /api/v1/auth/reset-password
 */
export async function resetPasswordApi(options: {
  token: string;
  newPassword: string;
  confirmPassword?: string;
}): Promise<{ message: string }> {
  const res = await fetch("/api/v1/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: options.token.trim(),
      newPassword: options.newPassword,
      confirmPassword: options.confirmPassword || options.newPassword,
    }),
  });

  return parseApiResponse<{ message: string }>(res);
}

/**
 * Admin provisions an Instructor account
 * POST /api/v1/admin/instructors
 */
export async function provisionInstructorApi(options: {
  name: string;
  email: string;
  password: string;
  headline?: string;
  bio?: string;
}): Promise<{ user: DemoUser }> {
  const res = await fetch("/api/v1/admin/instructors", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      name: options.name.trim(),
      email: options.email.trim(),
      password: options.password,
      headline: options.headline,
      bio: options.bio,
    }),
  });

  const data = await parseApiResponse<{ user: Record<string, unknown> }>(res);
  return { user: normalizeBackendUser(data.user) };
}

// -------------------------------------------------------------
// Compatibility fallbacks and non-sensitive helper utilities
// -------------------------------------------------------------

const ACCOUNTS_STORAGE_KEY = "verdant_accounts_registry_v2";

export function getStoredAccounts(): StoredAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveStoredAccounts(accounts: StoredAccount[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore quota issues
  }
}

export function authenticateUser(
  email: string,
  password: string,
  expectedRole?: UserRole
): DemoUser {
  const normalizedEmail = email.trim().toLowerCase();
  const role: UserRole = expectedRole || "student";
  const name = normalizedEmail.split("@")[0] || "Learner";

  const demoUser: DemoUser = {
    id: `local-${Date.now()}`,
    name,
    email: normalizedEmail,
    role,
    avatar:
      role === "admin"
        ? "/instructors/claire-dubois.svg"
        : role === "instructor"
          ? "/instructors/elena-vance.svg"
          : "/students/student-1.svg",
    emailVerified: true,
    mustChangePassword: false,
  };

  setClientSessionCookie(demoUser);
  return demoUser;
}

export function registerStudentAccount(
  fullName: string,
  email: string,
  password?: string
): DemoUser {
  void password;
  const demoUser: DemoUser = {
    id: `student-${Date.now()}`,
    name: fullName.trim(),
    email: email.trim(),
    role: "student",
    avatar: "/students/student-2.svg",
    emailVerified: false,
    mustChangePassword: false,
  };
  setClientSessionCookie(demoUser);
  return demoUser;
}

export function provisionAccountByAdmin(
  currentUser: DemoUser | null,
  options: {
    fullName: string;
    email: string;
    tempPassword: string;
    role: "instructor" | "admin";
  }
): StoredAccount {
  return {
    id: `${options.role}-${Date.now()}`,
    name: options.fullName.trim(),
    email: options.email.trim(),
    password: options.tempPassword,
    role: options.role,
    avatar:
      options.role === "admin"
        ? "/instructors/claire-dubois.svg"
        : "/instructors/elena-vance.svg",
    emailVerified: true,
    mustChangePassword: options.role === "instructor",
    createdAt: new Date().toISOString().split("T")[0],
  };
}

export function changeUserPassword(
  userId: string,
  newPassword: string
): DemoUser {
  void newPassword;
  const demoUser: DemoUser = {
    id: userId,
    name: "User",
    email: "user@example.com",
    role: "instructor",
    avatar: "/instructors/elena-vance.svg",
    emailVerified: true,
    mustChangePassword: false,
  };
  setClientSessionCookie(demoUser);
  return demoUser;
}

export function resolveDemoUserFromLogin(
  email: string,
  preferredRole?: DemoRole,
  rememberMe?: boolean
): DemoUser {
  const role: UserRole = (preferredRole as UserRole) || "student";
  const name = email.trim().split("@")[0] || "Learner";

  const user: DemoUser = {
    id: `user-${Date.now()}`,
    name,
    email: email.trim(),
    role,
    avatar:
      role === "admin"
        ? "/instructors/claire-dubois.svg"
        : role === "instructor"
          ? "/instructors/elena-vance.svg"
          : "/students/student-1.svg",
    emailVerified: true,
    rememberMe: Boolean(rememberMe),
  };
  setClientSessionCookie(user);
  return user;
}

export function createDemoRegisteredUser(
  fullName: string,
  email: string
): DemoUser {
  return registerStudentAccount(fullName, email);
}

export function createInstructorApplication(
  values: BecomeInstructorFormValues,
  profileImageName?: string
): InstructorApplicationRecord {
  return {
    id: `app-${Date.now()}`,
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    professionalTitle: values.professionalTitle.trim(),
    experience: values.experience.trim(),
    skills: values.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    shortBio: values.shortBio.trim(),
    whyTeach: values.whyTeach.trim(),
    profileImageName,
    status: "Pending Review",
    submittedAt: "Just now (Frontend Demo)",
  };
}

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
} {
  if (!password) return { score: 0, label: "Enter a password" };
  let points = 0;
  if (password.length >= 8) points += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) points += 1;

  if (points <= 1) return { score: 1, label: "Weak" };
  if (points === 2) return { score: 2, label: "Fair" };
  if (points === 3) return { score: 3, label: "Good" };
  return { score: 4, label: "Strong" };
}
