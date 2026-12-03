"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import { adminService } from "@/lib/services/admin.service";
import {
  DEFAULT_ADMIN_SETTINGS,
  INITIAL_ADMIN_ANNOUNCEMENTS,
  INITIAL_ADMIN_APPLICATIONS,
  INITIAL_ADMIN_BANNERS,
  INITIAL_ADMIN_CATEGORIES,
  INITIAL_ADMIN_COUPONS,
  INITIAL_ADMIN_COURSES,
  INITIAL_ADMIN_INSTRUCTORS,
  INITIAL_ADMIN_ORDERS,
  INITIAL_ADMIN_PAYMENTS,
  INITIAL_ADMIN_PAYOUTS,
  INITIAL_ADMIN_REFUNDS,
  INITIAL_ADMIN_REVIEWS,
  INITIAL_ADMIN_STUDENTS,
  INITIAL_ADMIN_TICKETS,
  INITIAL_ADMIN_USERS,
} from "@/data/adminDashboard";
import type {
  AdminAnnouncement,
  AdminBanner,
  AdminCategory,
  AdminCoupon,
  AdminCourse,
  AdminCourseStatus,
  AdminInstructor,
  AdminInstructorApplication,
  AdminOrder,
  AdminPaymentTransaction,
  AdminPayoutRequest,
  AdminPlatformSettings,
  AdminRefundRequest,
  AdminReview,
  AdminStudent,
  AdminSupportTicket,
  AdminUser,
  AdminUserRole,
  AdminUserStatus,
  OrderFulfillmentStatus,
  OrderPaymentStatus,
} from "@/types";

const ADMIN_STORAGE_KEY = "verdant_demo_admin_state_v2";
const APPS_STORAGE_KEY = "verdant_demo_instructor_apps_v1";

const LEGACY_IMAGE_MAP: Record<string, string> = {
  "/courses/nextjs-architecture.svg": "/courses/modern-nextjs-fullstack-architecture.svg",
  "/courses/design-systems.svg": "/courses/ui-ux-design-systems-figma.svg",
  "/courses/machine-learning.svg": "/courses/python-data-science-machine-learning.svg",
  "/courses/cloud-devops.svg": "/courses/cloud-security-zero-trust-fundamentals.svg",
  "/categories/web-dev.svg": "/categories/web-development.svg",
  "/categories/ui-ux.svg": "/categories/ui-ux-design.svg",
  "/categories/cloud-devops.svg": "/categories/cybersecurity.svg",
  "/instructors/marcus-thorne.svg": "/instructors/marcus-chen.svg",
  "/instructors/aria-montgomery.svg": "/instructors/sophia-kim.svg",
};

function normalizePath(path?: string): string {
  if (!path) return "";
  return LEGACY_IMAGE_MAP[path] || path;
}

interface PersistedAdminState {
  users: AdminUser[];
  students: AdminStudent[];
  instructors: AdminInstructor[];
  applications: AdminInstructorApplication[];
  courses: AdminCourse[];
  categories: AdminCategory[];
  orders: AdminOrder[];
  payments: AdminPaymentTransaction[];
  refunds: AdminRefundRequest[];
  coupons: AdminCoupon[];
  reviews: AdminReview[];
  tickets: AdminSupportTicket[];
  payouts: AdminPayoutRequest[];
  banners: AdminBanner[];
  announcements: AdminAnnouncement[];
  settings: AdminPlatformSettings;
}

const SERVER_SNAPSHOT: PersistedAdminState = {
  users: INITIAL_ADMIN_USERS,
  students: INITIAL_ADMIN_STUDENTS,
  instructors: INITIAL_ADMIN_INSTRUCTORS,
  applications: INITIAL_ADMIN_APPLICATIONS,
  courses: INITIAL_ADMIN_COURSES,
  categories: INITIAL_ADMIN_CATEGORIES,
  orders: INITIAL_ADMIN_ORDERS,
  payments: INITIAL_ADMIN_PAYMENTS,
  refunds: INITIAL_ADMIN_REFUNDS,
  coupons: INITIAL_ADMIN_COUPONS,
  reviews: INITIAL_ADMIN_REVIEWS,
  tickets: INITIAL_ADMIN_TICKETS,
  payouts: INITIAL_ADMIN_PAYOUTS,
  banners: INITIAL_ADMIN_BANNERS,
  announcements: INITIAL_ADMIN_ANNOUNCEMENTS,
  settings: DEFAULT_ADMIN_SETTINGS,
};

const FAKE_INSTRUCTOR_NAMES = [
  "Elena Vance",
  "Marcus Thorne",
  "Aria Montgomery",
  "Tariq Mansoor",
  "Instructor Bob",
  "Cat Instructor",
  "Instructor Alice",
];
const FAKE_STUDENT_NAMES = [
  "Alex Rivera",
  "Sofia Chen",
  "David Kim",
  "Liam O'Connor",
  "Sarah Jenkins",
  "Maya Patel",
  "Lucas Gomez",
  "Cat Student",
  "Course Student",
];
const FAKE_USER_NAMES = [
  ...FAKE_INSTRUCTOR_NAMES,
  ...FAKE_STUDENT_NAMES,
  "Clara Lindholm",
];

function cleanUsers(users: AdminUser[]): AdminUser[] {
  return users.filter((u) => !FAKE_USER_NAMES.includes(u.name));
}

function cleanInstructors(instructors: AdminInstructor[]): AdminInstructor[] {
  return instructors.filter((i) => !FAKE_INSTRUCTOR_NAMES.includes(i.name));
}

function cleanStudents(students: AdminStudent[]): AdminStudent[] {
  return students.filter((s) => !FAKE_STUDENT_NAMES.includes(s.name));
}

function cleanOrders(orders: AdminOrder[]): AdminOrder[] {
  return orders.filter(
    (o) =>
      !o.orderNumber?.startsWith("ORD-2026-100") &&
      !o.orderNumber?.startsWith("ORD-P10") &&
      !FAKE_STUDENT_NAMES.includes(o.studentName)
  );
}

let clientSnapshot: PersistedAdminState | null = null;
const listeners = new Set<() => void>();

function readAdminState(): PersistedAdminState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    let parsed: Partial<PersistedAdminState> = {};
    if (raw) {
      parsed = JSON.parse(raw);
      // Purge legacy demo data containing fake instructors, fake students, or fake orders
      const hasFakeInstructors =
        Array.isArray(parsed.instructors) &&
        parsed.instructors.some((i) =>
          FAKE_INSTRUCTOR_NAMES.includes(i.name)
        );
      const hasFakeOrders =
        Array.isArray(parsed.orders) &&
        parsed.orders.some(
          (o) =>
            o.orderNumber?.startsWith("ORD-2026-100") ||
            o.orderNumber?.startsWith("ORD-P10") ||
            FAKE_STUDENT_NAMES.includes(o.studentName)
        );
      const hasFakeUsers =
        Array.isArray(parsed.users) &&
        parsed.users.some((u) =>
          FAKE_USER_NAMES.includes(u.name)
        );
      const hasFakeStudents =
        Array.isArray(parsed.students) &&
        parsed.students.some((s) =>
          FAKE_STUDENT_NAMES.includes(s.name)
        );
      if (hasFakeInstructors || hasFakeOrders || hasFakeUsers || hasFakeStudents) {
        localStorage.removeItem(ADMIN_STORAGE_KEY);
        parsed = {};
      }
    }

    // Also merge external instructor submissions from AuthProvider if any
    let dynamicApps = Array.isArray(parsed.applications)
      ? parsed.applications
      : SERVER_SNAPSHOT.applications;
    try {
      const rawExternalApps = localStorage.getItem(APPS_STORAGE_KEY);
      if (rawExternalApps) {
        const externalApps = JSON.parse(rawExternalApps);
        if (Array.isArray(externalApps)) {
          const existingIds = new Set(dynamicApps.map((a) => a.id));
          const newApps: AdminInstructorApplication[] = externalApps
            .filter((ea) => !existingIds.has(ea.id))
            .map((ea) => ({
              id: ea.id,
              fullName: ea.fullName,
              email: ea.email,
              phone: ea.phone,
              professionalTitle: ea.professionalTitle,
              experience: ea.experience,
              skills: ea.skills,
              shortBio: ea.shortBio,
              whyTeach: ea.whyTeach,
              status: "Pending Review",
              submittedAt: ea.submittedAt || new Date().toISOString().split("T")[0],
            }));
          if (newApps.length > 0) {
            dynamicApps = [...newApps, ...dynamicApps];
          }
        }
      }
    } catch {
      // ignore
    }

    const rawUsers = cleanUsers(
      Array.isArray(parsed.users) ? parsed.users : SERVER_SNAPSHOT.users
    );
    const rawInstructors = cleanInstructors(
      Array.isArray(parsed.instructors)
        ? parsed.instructors
        : SERVER_SNAPSHOT.instructors
    );
    const rawStudents = cleanStudents(
      Array.isArray(parsed.students)
        ? parsed.students
        : SERVER_SNAPSHOT.students
    );
    const rawOrders = cleanOrders(
      Array.isArray(parsed.orders) ? parsed.orders : SERVER_SNAPSHOT.orders
    );

    return {
      users: (rawUsers.length > 0 ? rawUsers : SERVER_SNAPSHOT.users).map((u) => ({
        ...u,
        avatar: normalizePath(u.avatar),
      })),
      students: (rawStudents.length > 0 ? rawStudents : SERVER_SNAPSHOT.students).map((s) => ({
        ...s,
        avatar: normalizePath(s.avatar),
      })),
      instructors: (rawInstructors.length > 0 ? rawInstructors : SERVER_SNAPSHOT.instructors).map((i) => ({
        ...i,
        avatar: normalizePath(i.avatar),
      })),
      applications: dynamicApps,
      courses: (Array.isArray(parsed.courses) ? parsed.courses : SERVER_SNAPSHOT.courses).map((c) => ({
        ...c,
        thumbnail: normalizePath(c.thumbnail),
        instructorAvatar: normalizePath(c.instructorAvatar),
      })),
      categories: (Array.isArray(parsed.categories) ? parsed.categories : SERVER_SNAPSHOT.categories).map((c) => ({
        ...c,
        image: normalizePath(c.image),
      })),
      orders: rawOrders.map((o) => ({
        ...o,
        studentAvatar: normalizePath(o.studentAvatar),
        items: (o.items || []).map((it) => ({
          ...it,
          thumbnail: normalizePath(it.thumbnail),
        })),
      })),
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      refunds: Array.isArray(parsed.refunds) ? parsed.refunds : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : SERVER_SNAPSHOT.coupons,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      payouts: Array.isArray(parsed.payouts) ? parsed.payouts : [],
      banners: (Array.isArray(parsed.banners) ? parsed.banners : SERVER_SNAPSHOT.banners).map((b) => ({
        ...b,
        image: normalizePath(b.image),
      })),
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : SERVER_SNAPSHOT.announcements,
      settings: parsed.settings ? { ...DEFAULT_ADMIN_SETTINGS, ...parsed.settings } : SERVER_SNAPSHOT.settings,
    };
  } catch {
    return SERVER_SNAPSHOT;
  }
}

function getClientSnapshot(): PersistedAdminState {
  if (!clientSnapshot) {
    clientSnapshot = readAdminState();
  }
  return clientSnapshot;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function updateAdminState(
  updater: (prev: PersistedAdminState) => PersistedAdminState
) {
  const current = getClientSnapshot();
  const next = updater(current);
  clientSnapshot = next;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota limits
    }
  }
  listeners.forEach((listener) => listener());
}

export interface AdminStats {
  totalRevenue: number;
  totalStudents: number;
  totalInstructors: number;
  totalCourses: number;
  totalOrders: number;
  pendingApplications: number;
  pendingCourseApprovals: number;
  pendingRefunds: number;
  openTickets: number;
  pendingPayouts: number;
}

interface AdminContextType {
  users: AdminUser[];
  students: AdminStudent[];
  instructors: AdminInstructor[];
  applications: AdminInstructorApplication[];
  courses: AdminCourse[];
  categories: AdminCategory[];
  orders: AdminOrder[];
  payments: AdminPaymentTransaction[];
  refunds: AdminRefundRequest[];
  coupons: AdminCoupon[];
  reviews: AdminReview[];
  tickets: AdminSupportTicket[];
  payouts: AdminPayoutRequest[];
  banners: AdminBanner[];
  announcements: AdminAnnouncement[];
  settings: AdminPlatformSettings;
  stats: AdminStats;

  // Users
  addUser: (user: AdminUser) => void;
  suspendUser: (userId: string) => void;
  activateUser: (userId: string) => void;
  deleteUser: (userId: string) => void;
  editUser: (userId: string, data: Partial<AdminUser>) => void;
  refreshUsers: () => Promise<void>;
  refreshOrders: () => Promise<void>;

  // Students & Instructors
  toggleStudentStatus: (studentId: string) => void;
  toggleInstructorStatus: (instructorId: string) => void;

  // Instructor Applications
  approveApplication: (
    appId: string,
    options?: string | { password?: string; confirmPassword?: string; note?: string }
  ) => Promise<void>;
  rejectApplication: (appId: string, note?: string) => Promise<void>;
  refreshApplications: () => Promise<void>;

  // Courses & Approvals
  approveCourse: (
    courseId: string,
    schedule?: { startDate?: string; expiresAt?: string }
  ) => Promise<void>;
  updateCourseDates: (
    courseId: string,
    schedule: { startDate?: string; expiresAt?: string }
  ) => Promise<void>;
  rejectCourse: (courseId: string, feedback?: string) => Promise<void>;
  requestCourseChanges: (courseId: string, feedback: string) => void;
  deleteCourse: (courseId: string) => Promise<void>;
  toggleCourseStatus: (courseId: string, status: AdminCourseStatus) => void;
  refreshCourses: () => Promise<void>;

  // Categories
  addCategory: (data: Omit<AdminCategory, "id" | "courseCount" | "createdAt">) => void;
  updateCategory: (id: string, data: Partial<AdminCategory>) => void;
  deleteCategory: (id: string) => void;
  toggleCategoryStatus: (id: string) => void;

  // Orders & Payments
  updateOrderStatus: (
    orderId: string,
    orderStatus: OrderFulfillmentStatus,
    paymentStatus?: OrderPaymentStatus
  ) => void;

  // Refunds
  approveRefund: (refundId: string, note?: string) => void;
  rejectRefund: (refundId: string, note?: string) => void;

  // Coupons
  createCoupon: (data: Omit<AdminCoupon, "id" | "usageCount" | "createdAt">) => void;
  updateCoupon: (id: string, data: Partial<AdminCoupon>) => void;
  deleteCoupon: (id: string) => void;
  toggleCouponStatus: (id: string) => void;

  // Reviews
  toggleReviewVisibility: (reviewId: string) => void;
  deleteReview: (reviewId: string) => void;

  // Support
  replyTicket: (ticketId: string, message: string) => void;
  closeTicket: (ticketId: string) => void;
  reopenTicket: (ticketId: string) => void;

  // Payouts
  approvePayout: (payoutId: string) => void;
  rejectPayout: (payoutId: string, note?: string) => void;
  markPayoutPaid: (payoutId: string) => void;

  // Banners
  createBanner: (data: Omit<AdminBanner, "id" | "createdAt">) => void;
  updateBanner: (id: string, data: Partial<AdminBanner>) => void;
  deleteBanner: (id: string) => void;
  toggleBannerStatus: (id: string) => void;

  // Announcements
  createAnnouncement: (data: Omit<AdminAnnouncement, "id">) => void;
  updateAnnouncement: (id: string, data: Partial<AdminAnnouncement>) => void;
  deleteAnnouncement: (id: string) => void;
  toggleAnnouncementStatus: (id: string) => void;

  // Settings
  updateSettings: (data: Partial<AdminPlatformSettings>) => void;
  resetDemoData: () => void;
}

const AdminContext = createContext<AdminContextType | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    () => SERVER_SNAPSHOT
  );

  // Compute live admin statistics
  const totalRevenue = state.orders.reduce((acc, ord) => {
    return ord.paymentStatus === "Completed" ? acc + ord.totalAmount : acc;
  }, 0);

  const stats: AdminStats = {
    totalRevenue,
    totalStudents: state.students.length,
    totalInstructors: state.instructors.length,
    totalCourses: state.courses.filter((c) => c.status === "Published").length,
    totalOrders: state.orders.length,
    pendingApplications: state.applications.filter(
      (a) => a.status === "Pending Review"
    ).length,
    pendingCourseApprovals: state.courses.filter(
      (c) => c.status === "Pending"
    ).length,
    pendingRefunds: state.refunds.filter((r) => r.status === "Pending").length,
    openTickets: state.tickets.filter((t) => t.status !== "Closed").length,
    pendingPayouts: state.payouts.filter((p) => p.status === "Pending").length,
  };

  // Fetch real instructor applications from backend
  const refreshApplications = useCallback(async () => {
    try {
      const res = await adminService.fetchAdminInstructorApplications({ limit: 100 });
      if (res?.applications) {
        updateAdminState((prev) => ({
          ...prev,
          applications: res.applications,
        }));
      }
    } catch {
      // Silently ignore if not authorized or offline
    }
  }, []);

  // Fetch real users from backend
  const refreshUsers = useCallback(async () => {
    try {
      const res = await adminService.fetchAdminUsers({ limit: 100 });
      if (res?.users && res.users.length > 0) {
        const liveUsers: AdminUser[] = res.users.map((bu) => ({
          id: bu._id,
          name: bu.name,
          email: bu.email,
          role: (bu.role as AdminUserRole) || "student",
          avatar: bu.avatar || "/instructors/claire-dubois.svg",
          joinedDate: bu.createdAt ? bu.createdAt.split("T")[0] : "2026-11-20",
          status: (bu.status === "active" ? "Active" : "Suspended") as AdminUserStatus,
          coursesCount: bu.totalCourses ?? 0,
          earnings: bu.totalEarnings ?? 0,
          rating: 5.0,
          totalSpent: bu.totalSpent ?? 0,
        }));

        const liveInstructors: AdminInstructor[] = res.users
          .filter((bu) => bu.role === "instructor")
          .map((bu) => ({
            id: bu._id,
            name: bu.name,
            email: bu.email,
            phone: bu.phone || "",
            avatar: bu.avatar || "/instructors/claire-dubois.svg",
            professionalTitle: bu.headline || "Instructor",
            totalCourses: bu.totalCourses ?? 0,
            totalStudents: bu.totalStudents ?? (bu.totalCourses ? 1 : 0),
            totalEarnings: bu.totalEarnings ?? 0,
            rating: 5.0,
            status: (bu.status === "active" ? "Active" : "Suspended") as AdminUserStatus,
            courses: bu.courses || [],
          }));

        const liveStudents: AdminStudent[] = res.users
          .filter((bu) => bu.role === "student")
          .map((bu) => ({
            id: bu._id,
            name: bu.name,
            email: bu.email,
            phone: bu.phone || "",
            targetPreparation: bu.targetPreparation || "",
            avatar: bu.avatar || "/students/student-1.svg",
            enrolledCoursesCount: bu.enrolledCoursesCount ?? 0,
            totalSpent: bu.totalSpent ?? 0,
            registrationDate: bu.createdAt ? bu.createdAt.split("T")[0] : "2026-11-20",
            status: (bu.status === "active" ? "Active" : "Suspended") as AdminUserStatus,
            courses: bu.enrolledCourses || [],
          }));

        updateAdminState((prev) => ({
          ...prev,
          users: liveUsers,
          instructors: liveInstructors,
          students: liveStudents,
        }));
      }
    } catch {
      // Silently ignore if not authorized or offline
    }
  }, []);

  // Fetch real orders from backend
  const refreshOrders = useCallback(async () => {
    try {
      const res = await adminService.fetchAdminOrders({ limit: 100 });
      if (res && Array.isArray(res.orders)) {
        const liveOrders: AdminOrder[] = res.orders.map((bo) => ({
          id: bo._id,
          orderNumber: bo.orderNumber,
          studentName: bo.student?.name || "Student",
          studentEmail: bo.student?.email || "",
          studentAvatar: "/students/student-1.svg",
          items: (bo.items || []).map((it) => ({
            courseId: typeof it.course === "object" && it.course ? it.course._id || "" : it.course || "",
            title: it.courseTitle || it.title || "Course",
            price: it.price || 0,
            thumbnail: it.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg",
          })),
          subtotal: bo.subtotal || bo.totalAmount || 0,
          discount: bo.discountAmount || 0,
          totalAmount: bo.totalAmount || 0,
          paymentMethod: bo.paymentMethod || "Credit Card",
          paymentStatus:
            bo.paymentStatus === "completed" ||
            bo.paymentStatus === "paid" ||
            bo.orderStatus === "completed"
              ? "Completed"
              : bo.paymentStatus === "refunded"
                ? "Refunded"
                : "Pending",
          orderStatus:
            bo.orderStatus === "completed"
              ? "Completed"
              : bo.orderStatus === "cancelled"
                ? "Cancelled"
                : "Processing",
          createdAt: bo.createdAt
            ? bo.createdAt.split("T")[0]
            : new Date().toISOString().split("T")[0],
        }));

        updateAdminState((prev) => {
          const updatedStudents = prev.students.map((stu) => {
            const stuOrders = liveOrders.filter(
              (o) =>
                (o.studentEmail &&
                  o.studentEmail.toLowerCase() === stu.email.toLowerCase()) ||
                o.studentName.toLowerCase() === stu.name.toLowerCase() ||
                o.id === stu.id
            );
            if (stuOrders.length === 0) return stu;

            const spentFromOrders = stuOrders.reduce(
              (sum, o) =>
                sum +
                (o.paymentStatus === "Completed" || o.orderStatus === "Completed"
                  ? Number(o.totalAmount || 0)
                  : 0),
              0
            );

            const courseMap = new Map();
            (stu.courses || []).forEach((c) => courseMap.set(c.id, c));
            stuOrders.forEach((o) => {
              (o.items || []).forEach((it) => {
                if (it.courseId && !courseMap.has(it.courseId)) {
                  courseMap.set(it.courseId, {
                    id: it.courseId,
                    title: it.title,
                    thumbnail: it.thumbnail,
                  });
                }
              });
            });

            const mergedCourses = Array.from(courseMap.values());
            return {
              ...stu,
              totalSpent: Math.max(stu.totalSpent, spentFromOrders),
              enrolledCoursesCount: Math.max(
                stu.enrolledCoursesCount,
                mergedCourses.length
              ),
              courses: mergedCourses,
            };
          });

          return {
            ...prev,
            orders: liveOrders,
            students: updatedStudents,
          };
        });
      }
    } catch {
      // Silently ignore if offline
    }
  }, []);

  // Fetch real courses from backend
  const refreshCourses = useCallback(async () => {
    try {
      const res = await adminService.fetchAdminCourses({ limit: 100 });
      if (res && Array.isArray(res.courses)) {
        updateAdminState((prev) => ({
          ...prev,
          courses: res.courses,
        }));
      }
    } catch (err) {
      console.warn("Failed to refresh admin courses:", err);
    }
  }, []);

  useEffect(() => {
    refreshApplications();
    refreshUsers();
    refreshOrders();
    refreshCourses();
  }, [refreshApplications, refreshUsers, refreshOrders, refreshCourses]);

  // --- Users Actions ---
  const suspendUser = useCallback((userId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, status: "Suspended" } : u
      ),
      students: prev.students.map((s) =>
        s.id === userId ? { ...s, status: "Suspended" } : s
      ),
      instructors: prev.instructors.map((i) =>
        i.id === userId ? { ...i, status: "Suspended" } : i
      ),
    }));
    toast.success("User account has been suspended.");
  }, []);

  const activateUser = useCallback((userId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, status: "Active" } : u
      ),
      students: prev.students.map((s) =>
        s.id === userId ? { ...s, status: "Active" } : s
      ),
      instructors: prev.instructors.map((i) =>
        i.id === userId ? { ...i, status: "Active" } : i
      ),
    }));
    toast.success("User account has been activated.");
  }, []);

  const deleteUser = useCallback((userId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
      students: prev.students.filter((s) => s.id !== userId),
      instructors: prev.instructors.filter((i) => i.id !== userId),
    }));
    toast.success("User removed successfully.");
  }, []);

  const addUser = useCallback((newUser: AdminUser) => {
    updateAdminState((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
    }));
    toast.success(`User ${newUser.name} provisioned successfully.`);
  }, []);

  const editUser = useCallback((userId: string, data: Partial<AdminUser>) => {
    updateAdminState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, ...data } : u)),
    }));
    toast.success("User details updated.");
  }, []);

  const toggleStudentStatus = useCallback((studentId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      students: prev.students.map((s) => {
        if (s.id !== studentId) return s;
        const nextStatus = s.status === "Active" ? "Suspended" : "Active";
        toast.info(`Student status updated to ${nextStatus}.`);
        return { ...s, status: nextStatus };
      }),
      users: prev.users.map((u) => {
        if (u.id !== studentId && u.email !== prev.students.find((s) => s.id === studentId)?.email) return u;
        return { ...u, status: u.status === "Active" ? "Suspended" : "Active" };
      }),
    }));
  }, []);

  const toggleInstructorStatus = useCallback((instructorId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      instructors: prev.instructors.map((i) => {
        if (i.id !== instructorId) return i;
        const nextStatus = i.status === "Active" ? "Suspended" : "Active";
        toast.info(`Instructor status updated to ${nextStatus}.`);
        return { ...i, status: nextStatus };
      }),
      users: prev.users.map((u) => {
        if (u.id !== instructorId && u.email !== prev.instructors.find((i) => i.id === instructorId)?.email) return u;
        return { ...u, status: u.status === "Active" ? "Suspended" : "Active" };
      }),
    }));
  }, []);

  // --- Applications Actions ---
  const approveApplication = useCallback(
    async (
      appId: string,
      options?: string | { password?: string; confirmPassword?: string; note?: string }
    ) => {
      const note = typeof options === "string" ? options : options?.note;
      // 1. Call backend approval API with password setup
      const backendResult = await adminService.approveInstructorApplication(appId, options);

      // 2. Update local state
      updateAdminState((prev) => {
        const app = prev.applications.find((a) => a.id === appId);
        const updatedApps = prev.applications.map((a) =>
          a.id === appId
            ? {
              ...a,
              status: "Approved" as const,
              reviewNote: note || "Application approved by platform admin.",
            }
            : a
        );
        let updatedInstructors = prev.instructors;
        let updatedUsers = prev.users;

        if (app) {
          // Add to instructor list if not present
          if (!prev.instructors.some((i) => i.email.toLowerCase() === app.email.toLowerCase())) {
            const newInstructor: AdminInstructor = {
              id: backendResult?.user?._id || `inst-${Date.now()}`,
              name: app.fullName,
              email: app.email,
              avatar: "/instructors/elena-vance.svg",
              professionalTitle: app.professionalTitle,
              totalCourses: 0,
              totalStudents: 0,
              totalEarnings: 0,
              rating: 5.0,
              status: "Active",
            };
            updatedInstructors = [newInstructor, ...prev.instructors];
          }
          // Upgrade or create user record
          if (!prev.users.some((u) => u.email.toLowerCase() === app.email.toLowerCase())) {
            const newUser: AdminUser = {
              id: backendResult?.user?._id || `usr-${Date.now()}`,
              name: app.fullName,
              email: app.email,
              role: "instructor",
              avatar: "/instructors/elena-vance.svg",
              joinedDate: new Date().toISOString().split("T")[0],
              status: "Active",
              coursesCount: 0,
              earnings: 0,
              rating: 5.0,
            };
            updatedUsers = [newUser, ...prev.users];
          } else {
            updatedUsers = prev.users.map((u) =>
              u.email.toLowerCase() === app.email.toLowerCase()
                ? { ...u, role: "instructor" as const, status: "Active" as const }
                : u
            );
          }
        }

        return {
          ...prev,
          applications: updatedApps,
          instructors: updatedInstructors,
          users: updatedUsers,
        };
      });
      toast.success("Instructor application approved! Password configured successfully.");
      await refreshApplications();
    },
    [refreshApplications]
  );

  const rejectApplication = useCallback(async (appId: string, note?: string) => {
    try {
      await adminService.rejectInstructorApplication(appId, note);
    } catch (err: unknown) {
      console.warn("Backend rejection error:", err);
    }
    updateAdminState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId
          ? { ...a, status: "Rejected" as const, reviewNote: note || "Does not meet current requirements." }
          : a
      ),
    }));
    toast.info("Instructor application has been rejected.");
  }, []);

  // --- Course & Approval Actions ---
  const approveCourse = useCallback(
    async (
      courseId: string,
      schedule?: { startDate?: string; expiresAt?: string }
    ) => {
      try {
        await adminService.approveCourse(courseId, schedule);
        updateAdminState((prev) => ({
          ...prev,
          courses: prev.courses.map((c) =>
            c.id === courseId
              ? {
                  ...c,
                  status: "Published" as const,
                  reviewFeedback: undefined,
                  startDate: schedule?.startDate || c.startDate,
                  expiresAt: schedule?.expiresAt || c.expiresAt,
                }
              : c
          ),
        }));
        toast.success("Course approved and published to public catalog.");
        await refreshCourses();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to approve course.";
        console.error("Failed to approve course:", err);
        toast.error(msg);
      }
    },
    [refreshCourses]
  );

  const updateCourseDates = useCallback(
    async (
      courseId: string,
      schedule: { startDate?: string; expiresAt?: string }
    ) => {
      try {
        await adminService.updateCourseDates(courseId, schedule);
        toast.success("Course start and expiry dates updated.");
        await refreshCourses();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to update course schedule.";
        console.error("Failed to update course schedule:", err);
        toast.error(msg);
        throw err;
      }
    },
    [refreshCourses]
  );

  const rejectCourse = useCallback(
    async (courseId: string, feedback?: string) => {
      const reason =
        feedback?.trim() ||
        "Course curriculum does not meet publication standards.";
      try {
        await adminService.rejectCourse(courseId, {
          rejectionReason: reason,
          feedback: reason,
        });
        updateAdminState((prev) => ({
          ...prev,
          courses: prev.courses.map((c) =>
            c.id === courseId
              ? {
                ...c,
                status: "Rejected" as const,
                reviewFeedback: reason,
              }
              : c
          ),
        }));
        toast.error("Course submission rejected.");
        await refreshCourses();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to reject course.";
        console.error("Failed to reject course:", err);
        toast.error(msg);
      }
    },
    [refreshCourses]
  );

  const requestCourseChanges = useCallback(
    async (courseId: string, feedback: string) => {
      const reason = feedback.trim() || "Revisions requested by administrator.";
      try {
        await adminService.rejectCourse(courseId, {
          rejectionReason: reason,
          feedback: reason,
        });
        updateAdminState((prev) => ({
          ...prev,
          courses: prev.courses.map((c) =>
            c.id === courseId
              ? {
                  ...c,
                  status: "Rejected" as const,
                  reviewFeedback: reason,
                }
              : c
          ),
        }));
        toast.info("Requested revision changes sent to the instructor.");
        await refreshCourses();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to send revision request.";
        console.error("Failed to request course changes:", err);
        toast.error(msg);
      }
    },
    [refreshCourses]
  );

  const deleteCourse = useCallback(
    async (courseId: string) => {
      try {
        await adminService.deleteCourse(courseId);
        updateAdminState((prev) => ({
          ...prev,
          courses: prev.courses.filter((c) => c.id !== courseId),
        }));
        toast.success("Course deleted successfully.");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to delete course.";
        console.error("Failed to delete course:", err);
        toast.error(msg);
      }
    },
    []
  );

  const toggleCourseStatus = useCallback(
    (courseId: string, status: AdminCourseStatus) => {
      updateAdminState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === courseId ? { ...c, status } : c
        ),
      }));
      toast.info(`Course status updated to ${status}.`);
    },
    []
  );

  // --- Categories Actions ---
  const addCategory = useCallback(
    (data: Omit<AdminCategory, "id" | "courseCount" | "createdAt">) => {
      const newCategory: AdminCategory = {
        ...data,
        id: `cat-${Date.now()}`,
        courseCount: 0,
        createdAt: new Date().toISOString().split("T")[0],
      };
      updateAdminState((prev) => ({
        ...prev,
        categories: [newCategory, ...prev.categories],
      }));
      toast.success(`Category "${data.name}" created successfully.`);
    },
    []
  );

  const updateCategory = useCallback(
    (id: string, data: Partial<AdminCategory>) => {
      updateAdminState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id ? { ...c, ...data } : c
        ),
      }));
      toast.success("Category updated.");
    },
    []
  );

  const deleteCategory = useCallback((id: string) => {
    updateAdminState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
    toast.success("Category removed.");
  }, []);

  const toggleCategoryStatus = useCallback((id: string) => {
    updateAdminState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => {
        if (c.id !== id) return c;
        const nextStatus = c.status === "Active" ? "Hidden" : "Active";
        toast.info(`Category status set to ${nextStatus}.`);
        return { ...c, status: nextStatus };
      }),
    }));
  }, []);

  // --- Orders Actions ---
  const updateOrderStatus = useCallback(
    (
      orderId: string,
      orderStatus: OrderFulfillmentStatus,
      paymentStatus?: OrderPaymentStatus
    ) => {
      updateAdminState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
              ...o,
              orderStatus,
              ...(paymentStatus ? { paymentStatus } : {}),
            }
            : o
        ),
      }));
      toast.success("Order status updated.");
    },
    []
  );

  // --- Refunds Actions ---
  const approveRefund = useCallback((refundId: string, note?: string) => {
    updateAdminState((prev) => {
      const targetRefund = prev.refunds.find((r) => r.id === refundId);
      const updatedRefunds = prev.refunds.map((r) =>
        r.id === refundId
          ? {
            ...r,
            status: "Approved" as const,
            processedDate: new Date().toISOString().split("T")[0],
            adminNote: note || "Refund approved and credited to buyer.",
          }
          : r
      );
      const updatedOrders = prev.orders.map((o) =>
        targetRefund && o.id === targetRefund.orderId
          ? {
            ...o,
            paymentStatus: "Refunded" as const,
            orderStatus: "Cancelled" as const,
          }
          : o
      );
      return {
        ...prev,
        refunds: updatedRefunds,
        orders: updatedOrders,
      };
    });
    toast.success("Refund approved. Order status changed to Refunded.");
  }, []);

  const rejectRefund = useCallback((refundId: string, note?: string) => {
    updateAdminState((prev) => ({
      ...prev,
      refunds: prev.refunds.map((r) =>
        r.id === refundId
          ? {
            ...r,
            status: "Rejected" as const,
            processedDate: new Date().toISOString().split("T")[0],
            adminNote: note || "Refund request did not meet policy criteria.",
          }
          : r
      ),
    }));
    toast.info("Refund request rejected.");
  }, []);

  // --- Coupons Actions ---
  const createCoupon = useCallback(
    (data: Omit<AdminCoupon, "id" | "usageCount" | "createdAt">) => {
      const newCoupon: AdminCoupon = {
        ...data,
        id: `cpn-${Date.now()}`,
        usageCount: 0,
        createdAt: new Date().toISOString().split("T")[0],
      };
      updateAdminState((prev) => ({
        ...prev,
        coupons: [newCoupon, ...prev.coupons],
      }));
      toast.success(`Coupon code ${data.code} created.`);
    },
    []
  );

  const updateCoupon = useCallback((id: string, data: Partial<AdminCoupon>) => {
    updateAdminState((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) => (c.id === id ? { ...c, ...data } : c)),
    }));
    toast.success("Coupon updated.");
  }, []);

  const deleteCoupon = useCallback((id: string) => {
    updateAdminState((prev) => ({
      ...prev,
      coupons: prev.coupons.filter((c) => c.id !== id),
    }));
    toast.success("Coupon deleted.");
  }, []);

  const toggleCouponStatus = useCallback((id: string) => {
    updateAdminState((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) => {
        if (c.id !== id) return c;
        const nextStatus = c.status === "Active" ? "Disabled" : "Active";
        toast.info(`Coupon status set to ${nextStatus}.`);
        return { ...c, status: nextStatus };
      }),
    }));
  }, []);

  // --- Reviews Actions ---
  const toggleReviewVisibility = useCallback((reviewId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) => {
        if (r.id !== reviewId) return r;
        const nextStatus = r.status === "Published" ? "Hidden" : "Published";
        toast.info(`Review is now ${nextStatus}.`);
        return { ...r, status: nextStatus };
      }),
    }));
  }, []);

  const deleteReview = useCallback((reviewId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((r) => r.id !== reviewId),
    }));
    toast.success("Review deleted.");
  }, []);

  // --- Support Actions ---
  const replyTicket = useCallback((ticketId: string, message: string) => {
    updateAdminState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        const newMsg = {
          id: `msg-${Date.now()}`,
          sender: "admin" as const,
          senderName: "Clara Lindholm",
          senderAvatar: "/instructors/claire-dubois.svg",
          text: message,
          timestamp: new Date().toISOString().replace("T", " ").substring(0, 16),
        };
        return {
          ...t,
          status: "In Progress" as const,
          messages: [...t.messages, newMsg],
        };
      }),
    }));
    toast.success("Reply sent to customer ticket.");
  }, []);

  const closeTicket = useCallback((ticketId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId ? { ...t, status: "Closed" as const } : t
      ),
    }));
    toast.info("Ticket marked as Closed.");
  }, []);

  const reopenTicket = useCallback((ticketId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId ? { ...t, status: "Open" as const } : t
      ),
    }));
    toast.info("Ticket reopened.");
  }, []);

  // --- Payouts Actions ---
  const approvePayout = useCallback((payoutId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      payouts: prev.payouts.map((p) =>
        p.id === payoutId
          ? {
            ...p,
            status: "Approved" as const,
            processedDate: new Date().toISOString().split("T")[0],
          }
          : p
      ),
    }));
    toast.success("Payout request approved for disbursement.");
  }, []);

  const rejectPayout = useCallback((payoutId: string, note?: string) => {
    updateAdminState((prev) => ({
      ...prev,
      payouts: prev.payouts.map((p) =>
        p.id === payoutId
          ? {
            ...p,
            status: "Rejected" as const,
            note: note || "Payout declined due to payment account mismatch.",
            processedDate: new Date().toISOString().split("T")[0],
          }
          : p
      ),
    }));
    toast.info("Payout request rejected.");
  }, []);

  const markPayoutPaid = useCallback((payoutId: string) => {
    updateAdminState((prev) => ({
      ...prev,
      payouts: prev.payouts.map((p) =>
        p.id === payoutId
          ? {
            ...p,
            status: "Paid" as const,
            processedDate: new Date().toISOString().split("T")[0],
          }
          : p
      ),
    }));
    toast.success("Payout marked as Paid & Funds Transferred.");
  }, []);

  // --- Banners Actions ---
  const createBanner = useCallback(
    (data: Omit<AdminBanner, "id" | "createdAt">) => {
      const newBanner: AdminBanner = {
        ...data,
        id: `bnr-${Date.now()}`,
        createdAt: new Date().toISOString().split("T")[0],
      };
      updateAdminState((prev) => ({
        ...prev,
        banners: [newBanner, ...prev.banners],
      }));
      toast.success("Promotional banner created.");
    },
    []
  );

  const updateBanner = useCallback((id: string, data: Partial<AdminBanner>) => {
    updateAdminState((prev) => ({
      ...prev,
      banners: prev.banners.map((b) => (b.id === id ? { ...b, ...data } : b)),
    }));
    toast.success("Banner updated.");
  }, []);

  const deleteBanner = useCallback((id: string) => {
    updateAdminState((prev) => ({
      ...prev,
      banners: prev.banners.filter((b) => b.id !== id),
    }));
    toast.success("Banner deleted.");
  }, []);

  const toggleBannerStatus = useCallback((id: string) => {
    updateAdminState((prev) => ({
      ...prev,
      banners: prev.banners.map((b) => {
        if (b.id !== id) return b;
        const nextStatus = b.status === "Active" ? "Inactive" : "Active";
        toast.info(`Banner status set to ${nextStatus}.`);
        return { ...b, status: nextStatus };
      }),
    }));
  }, []);

  // --- Announcements Actions ---
  const createAnnouncement = useCallback(
    (data: Omit<AdminAnnouncement, "id">) => {
      const newAnnouncement: AdminAnnouncement = {
        ...data,
        id: `anc-${Date.now()}`,
      };
      updateAdminState((prev) => ({
        ...prev,
        announcements: [newAnnouncement, ...prev.announcements],
      }));
      toast.success("Announcement published.");
    },
    []
  );

  const updateAnnouncement = useCallback(
    (id: string, data: Partial<AdminAnnouncement>) => {
      updateAdminState((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === id ? { ...a, ...data } : a
        ),
      }));
      toast.success("Announcement updated.");
    },
    []
  );

  const deleteAnnouncement = useCallback((id: string) => {
    updateAdminState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
    toast.success("Announcement deleted.");
  }, []);

  const toggleAnnouncementStatus = useCallback((id: string) => {
    updateAdminState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => {
        if (a.id !== id) return a;
        const nextStatus = a.status === "Published" ? "Draft" : "Published";
        toast.info(`Announcement status set to ${nextStatus}.`);
        return { ...a, status: nextStatus };
      }),
    }));
  }, []);

  // --- Settings Actions ---
  const updateSettings = useCallback(
    (data: Partial<AdminPlatformSettings>) => {
      updateAdminState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...data,
          emailNotifications: {
            ...prev.settings.emailNotifications,
            ...(data.emailNotifications || {}),
          },
        },
      }));
      toast.success("Platform settings saved successfully.");
    },
    []
  );

  const resetDemoData = useCallback(() => {
    updateAdminState(() => SERVER_SNAPSHOT);
    toast.success("Admin demo state reset to pristine initial values.");
  }, []);

  return (
    <AdminContext.Provider
      value={{
        users: state.users,
        students: state.students,
        instructors: state.instructors,
        applications: state.applications,
        courses: state.courses,
        categories: state.categories,
        orders: state.orders,
        payments: state.payments,
        refunds: state.refunds,
        coupons: state.coupons,
        reviews: state.reviews,
        tickets: state.tickets,
        payouts: state.payouts,
        banners: state.banners,
        announcements: state.announcements,
        settings: state.settings,
        stats,

        addUser,
        suspendUser,
        activateUser,
        deleteUser,
        editUser,
        toggleStudentStatus,
        toggleInstructorStatus,
        approveApplication,
        rejectApplication,
        refreshApplications,
        refreshUsers,
        refreshOrders,
        refreshCourses,
        approveCourse,
        updateCourseDates,
        rejectCourse,
        requestCourseChanges,
        deleteCourse,
        toggleCourseStatus,
        addCategory,
        updateCategory,
        deleteCategory,
        toggleCategoryStatus,
        updateOrderStatus,
        approveRefund,
        rejectRefund,
        createCoupon,
        updateCoupon,
        deleteCoupon,
        toggleCouponStatus,
        toggleReviewVisibility,
        deleteReview,
        replyTicket,
        closeTicket,
        reopenTicket,
        approvePayout,
        rejectPayout,
        markPayoutPaid,
        createBanner,
        updateBanner,
        deleteBanner,
        toggleBannerStatus,
        createAnnouncement,
        updateAnnouncement,
        deleteAnnouncement,
        toggleAnnouncementStatus,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}

