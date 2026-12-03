import {
  COURSES,
  getCourseBySlug as findCourseBySlug,
  getCoursesByCategory as findCoursesByCategory,
  getCoursesByInstructor as findCoursesByInstructor,
  getRelatedCourses as findRelatedCourses,
} from "@/data/courses";
import type {
  Course,
  CourseFaq,
  CourseLevel,
  CourseProject,
  CourseStatus,
  CourseTechItem,
  PlannedModule,
  Review,
} from "@/types";
import { getReviewsByCourseId } from "@/data/reviews";

export type DurationBucket = "0-3" | "3-6" | "6-12" | "12+";
export type PriceFilter = "all" | "free" | "paid";
export type OtherFlag = "featured" | "bestseller" | "new";
export type CourseSortOption =
  | "popular"
  | "rating"
  | "newest"
  | "price-asc"
  | "price-desc"
  | "name";

export interface CourseFilterCriteria {
  categories: string[];
  levels: CourseLevel[];
  price: PriceFilter;
  minRating: number | null;
  durations: DurationBucket[];
  other: OtherFlag[];
}

function getBaseApiUrl(): string {
  if (typeof window === "undefined") {
    return process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
  }
  return "";
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Normalizes backend MongoDB Course document into standard frontend Course shape
 */
export function normalizeBackendCourse(raw: Record<string, unknown>): Course {
  const cat =
    typeof raw.category === "object" && raw.category !== null
      ? (raw.category as Record<string, unknown>)
      : {};
  const inst =
    typeof raw.instructor === "object" && raw.instructor !== null
      ? (raw.instructor as Record<string, unknown>)
      : {};

  const rawLevel = String(raw.level || "Beginner").toLowerCase();
  let level: CourseLevel = "Beginner";
  if (rawLevel === "intermediate") level = "Intermediate";
  else if (rawLevel === "advanced") level = "Advanced";

  const rawStatus = String(raw.status || "Published").toLowerCase();
  let status: CourseStatus = "Published";
  if (rawStatus === "draft") status = "Draft";
  else if (rawStatus === "pending_approval" || rawStatus === "pending approval")
    status = "Pending Approval";
  else if (rawStatus === "rejected") status = "Rejected";
  else if (rawStatus === "expired") status = "Expired";

  const curriculum = Array.isArray(raw.curriculum)
    ? raw.curriculum.map((sec: Record<string, unknown>) => ({
        id: String(sec.id || ""),
        title: String(sec.title || ""),
        lessons: Array.isArray(sec.lessons)
          ? sec.lessons.map((l: Record<string, unknown>) => ({
              id: String(l.id || ""),
              title: String(l.title || ""),
              duration: String(l.duration || "10m"),
              durationMinutes: Number(l.durationMinutes || 10),
              isFreePreview: Boolean(l.isFreePreview),
              description: String(l.description || ""),
            }))
          : [],
      }))
    : [];

  const rawUpdated = raw.updatedAt || raw.lastUpdated;
  const lastUpdated =
    typeof rawUpdated === "string"
      ? new Date(rawUpdated).toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        })
      : "Recently";

  return {
    id: String(raw.id || raw._id || ""),
    slug: String(raw.slug || ""),
    title: String(raw.title || ""),
    subtitle: String(raw.subtitle || ""),
    description: String(raw.description || ""),
    longDescription: Array.isArray(raw.longDescription)
      ? (raw.longDescription as string[])
      : [],
    thumbnail: String(
      raw.thumbnail && String(raw.thumbnail).trim().length > 0
        ? String(raw.thumbnail).trim()
        : "/courses/modern-nextjs-fullstack-architecture.svg"
    ),
    instructorId: String(inst.id || inst._id || raw.instructor || ""),
    instructorName: String(inst.name || "Verdant Instructor"),
    instructorSlug: String(
      inst.slug || slugify(String(inst.name || "instructor"))
    ),
    instructorImage:
      typeof inst.avatar === "string" ? inst.avatar.trim() : "",
    instructorTitle: String(inst.headline || "Instructor"),
    instructorBio: typeof inst.bio === "string" ? inst.bio : "",
    categorySlug: String(cat.slug || raw.categorySlug || "web-development"),
    categoryName: String(cat.name || raw.categoryName || "Web Development"),
    price: Number(raw.price || 0),
    originalPrice: Number(raw.originalPrice || raw.price || 0),
    rating: Number(raw.rating ?? 0),
    reviewCount: Number(raw.reviewCount ?? 0),
    studentsCount: Number(raw.studentsCount ?? 0),
    durationHours: Number(raw.durationHours ?? 0),
    durationLabel: String(
      raw.durationLabel && String(raw.durationLabel).trim().length > 0
        ? String(raw.durationLabel).trim()
        : Number(raw.durationHours) > 0
          ? `${raw.durationHours} hours`
          : ""
    ),
    lessonsCount: Number(
      raw.lessonsCount ||
        curriculum.reduce((acc, sec) => acc + sec.lessons.length, 0)
    ),
    level,
    language: String(raw.language || "English"),
    lastUpdated,
    isFeatured: Boolean(raw.isFeatured),
    isBestSeller: Boolean(raw.isBestSeller),
    isNew: Boolean(raw.isNew),
    tags: Array.isArray(raw.tags) ? (raw.tags as string[]) : [],
    techStack: Array.isArray(raw.techStack)
      ? (raw.techStack as (string | CourseTechItem)[])
      : undefined,
    projects: Array.isArray(raw.projects)
      ? (raw.projects as CourseProject[])
      : undefined,
    faqs: Array.isArray(raw.faqs) ? (raw.faqs as CourseFaq[]) : undefined,
    plannedModules: Array.isArray(raw.plannedModules)
      ? (raw.plannedModules as PlannedModule[])
      : undefined,
    learningOutcomes: Array.isArray(raw.learningOutcomes)
      ? (raw.learningOutcomes as string[])
      : [],
    requirements: Array.isArray(raw.requirements)
      ? (raw.requirements as string[])
      : [],
    curriculum,
    status,
    startDate: typeof raw.startDate === "string" ? raw.startDate : undefined,
    expiresAt: typeof raw.expiresAt === "string" ? raw.expiresAt : undefined,
  };
}

/**
 * Fetches published courses from backend REST API with fallback to static demo courses
 */
export async function fetchCoursesApi(options?: {
  search?: string;
  category?: string;
  level?: string;
  price?: string;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<Course[]> {
  try {
    const baseUrl = getBaseApiUrl();
    const params = new URLSearchParams();
    if (options?.search) params.set("search", options.search);
    if (options?.category) params.set("category", options.category);
    if (options?.level) params.set("level", options.level);
    if (options?.price) params.set("price", options.price);
    if (options?.sort) params.set("sort", options.sort);
    if (options?.page) params.set("page", String(options.page));
    if (options?.limit) params.set("limit", String(options.limit));

    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await fetch(`${baseUrl}/api/v1/courses${qs}`, {
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }

    const json = await res.json();
    const items = json?.data?.items || json?.data || [];
    if (Array.isArray(items) && items.length > 0) {
      return items.map((item: Record<string, unknown>) =>
        normalizeBackendCourse(item)
      );
    }
  } catch (err) {
    console.warn("[COURSE SERVICE] Falling back to local courses:", err);
  }

  return COURSES;
}

/**
 * Fetches a single course by slug from backend REST API with fallback
 */
export async function fetchCourseBySlugApi(
  slug: string
): Promise<Course | undefined> {
  if (!slug) return undefined;
  const decoded = decodeURIComponent(slug).trim().toLowerCase();
  const normalized = decoded.replace(/[\s_]+/g, "-");

  try {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(
      `${baseUrl}/api/v1/courses/${encodeURIComponent(normalized)}`,
      {
        cache: "no-store",
      }
    );

    if (res.ok) {
      const json = await res.json();
      if (json?.data) {
        return normalizeBackendCourse(json.data as Record<string, unknown>);
      }
    }
  } catch (err) {
    console.warn(`[COURSE SERVICE] Falling back for slug '${slug}':`, err);
  }

  return findCourseBySlug(normalized) || findCourseBySlug(slug);
}

// Synchronous exports for backwards compatibility
export function getAllCourses(): Course[] {
  return COURSES;
}

export function getFeaturedCourses(limit = 6): Course[] {
  return COURSES.filter((course) => course.isFeatured).slice(0, limit);
}

export function getCourseBySlug(slug: string): Course | undefined {
  return findCourseBySlug(slug);
}

export function getCoursesByCategory(categorySlug: string): Course[] {
  return findCoursesByCategory(categorySlug);
}

export function getCoursesByInstructor(instructorSlug: string): Course[] {
  return findCoursesByInstructor(instructorSlug);
}

export function getRelatedCourses(course: Course, limit = 3): Course[] {
  return findRelatedCourses(course, limit);
}

/**
 * Fetch up to `limit` published related courses from the backend API.
 * Excludes the current course and returns [] if live data is unavailable.
 */
export async function getRelatedCoursesAsync(
  course: Course,
  limit = 3
): Promise<Course[]> {
  try {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(`${baseUrl}/api/v1/courses?limit=12`, {
      cache: "no-store",
    });
    if (!res.ok) return [];

    const json = (await res.json()) as {
      data?:
        | {
            items?: Array<Record<string, unknown>>;
            courses?: Array<Record<string, unknown>>;
          }
        | Array<Record<string, unknown>>;
    };

    const rawCourses = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.data?.items)
        ? json.data.items
        : Array.isArray(json?.data?.courses)
          ? json.data.courses
          : [];

    const normalized = rawCourses
      .map(normalizeBackendCourse)
      .filter(
        (c) =>
          c.id !== course.id &&
          c.slug !== course.slug &&
          c.status === "Published"
      );

    // Prefer same category first, then remaining published courses
    const sameCategory = normalized.filter(
      (c) => c.categorySlug === course.categorySlug
    );
    const others = normalized.filter(
      (c) => c.categorySlug !== course.categorySlug
    );

    return [...sameCategory, ...others].slice(0, limit);
  } catch {
    return [];
  }
}

// Async API-first helpers
export async function getAllCoursesAsync(): Promise<Course[]> {
  return fetchCoursesApi();
}

export async function getFeaturedCoursesAsync(limit = 6): Promise<Course[]> {
  const courses = await fetchCoursesApi();
  const featured = courses.filter((c) => c.isFeatured);
  return (featured.length > 0 ? featured : courses).slice(0, limit);
}

export async function getCourseBySlugAsync(
  slug: string
): Promise<Course | undefined> {
  return fetchCourseBySlugApi(slug);
}

export async function getCoursesByCategoryAsync(
  categorySlug: string
): Promise<Course[]> {
  return fetchCoursesApi({ category: categorySlug });
}

export function matchesDurationBucket(
  hours: number,
  bucket: DurationBucket
): boolean {
  if (bucket === "0-3") return hours >= 0 && hours <= 3;
  if (bucket === "3-6") return hours > 3 && hours <= 6;
  if (bucket === "6-12") return hours > 6 && hours <= 12;
  return hours > 12;
}

export function filterAndSortCourses(
  courses: Course[],
  options: {
    searchQuery?: string;
    filters: CourseFilterCriteria;
    sortBy: CourseSortOption;
    lockedCategorySlug?: string;
  }
): Course[] {
  const q = (options.searchQuery ?? "").trim().toLowerCase();
  const { filters, sortBy, lockedCategorySlug } = options;

  const filtered = courses.filter((course) => {
    if (lockedCategorySlug && course.categorySlug !== lockedCategorySlug) {
      return false;
    }

    if (q) {
      const hay = [
        course.title,
        course.subtitle,
        course.description,
        course.instructorName,
        course.categoryName,
        ...course.tags,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (
      !lockedCategorySlug &&
      filters.categories.length > 0 &&
      !filters.categories.includes(course.categorySlug)
    ) {
      return false;
    }

    if (filters.levels.length > 0 && !filters.levels.includes(course.level)) {
      return false;
    }

    if (filters.price === "free" && course.price !== 0) return false;
    if (filters.price === "paid" && course.price === 0) return false;

    if (filters.minRating !== null && course.rating < filters.minRating) {
      return false;
    }

    if (
      filters.durations.length > 0 &&
      !filters.durations.some((d) => matchesDurationBucket(course.durationHours, d))
    ) {
      return false;
    }

    if (filters.other.length > 0) {
      const matchesOther = filters.other.every((flag) => {
        if (flag === "featured") return course.isFeatured;
        if (flag === "bestseller") return course.isBestSeller;
        if (flag === "new") return course.isNew;
        return true;
      });
      if (!matchesOther) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (sortBy === "popular") return b.studentsCount - a.studentsCount;
    if (sortBy === "rating") return b.rating - a.rating;
    if (sortBy === "newest") return Number(b.isNew) - Number(a.isNew);
    if (sortBy === "price-asc") return a.price - b.price;
    if (sortBy === "price-desc") return b.price - a.price;
    return a.title.localeCompare(b.title);
  });

  return sorted;
}

/**
 * Fetch live course reviews from backend API (returns [] if none or unavailable).
 * Falls back to static demo reviews only for non-ObjectId demo course IDs.
 */
export async function fetchCourseReviewsApi(courseId: string): Promise<Review[]> {
  const isMongoObjectId = /^[a-f0-9]{24}$/i.test(courseId);
  if (!isMongoObjectId) {
    return getReviewsByCourseId(courseId);
  }

  try {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(
      `${baseUrl}/api/v1/reviews/course/${encodeURIComponent(courseId)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: {
        reviews?: Array<Record<string, unknown>>;
      } | Array<Record<string, unknown>>;
    };

    const rawList = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.data?.reviews)
        ? json.data.reviews
        : [];

    return rawList.map((rev, idx) => {
      const student =
        typeof rev.student === "object" && rev.student !== null
          ? (rev.student as Record<string, unknown>)
          : {};
      const createdAt = rev.createdAt
        ? new Date(String(rev.createdAt)).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "Recently";

      return {
        id: String(rev._id || rev.id || `rev-${idx}`),
        courseId,
        courseTitle: String(rev.courseTitle || ""),
        instructorSlug: "",
        studentName: String(student.name || rev.studentName || "Verified Learner"),
        studentRole: String(student.headline || "Student"),
        studentImage: String(student.avatar || "/students/student-1.svg"),
        rating: Number(rev.rating || 0),
        date: createdAt,
        comment: String(rev.comment || rev.reviewText || ""),
      };
    });
  } catch {
    return [];
  }
}
