import { CATEGORIES, getCategoryBySlug as findCategoryBySlug } from "@/data/categories";
import type { Category } from "@/types";

function getBaseApiUrl(): string {
  if (typeof window === "undefined") {
    return process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
  }
  return "";
}

/**
 * Normalizes backend MongoDB Category document to frontend Category shape
 */
export function normalizeBackendCategory(raw: Record<string, unknown>): Category {
  const allowedIcons = [
    "Code2",
    "Terminal",
    "Palette",
    "BarChart3",
    "Megaphone",
    "Briefcase",
    "Camera",
    "Sparkles",
    "Cpu",
    "ShieldCheck",
  ] as const;

  const iconCandidate = String(raw.iconName || "");
  const iconName = (allowedIcons as readonly string[]).includes(iconCandidate)
    ? (iconCandidate as Category["iconName"])
    : "Code2";

  return {
    id: String(raw.id || raw._id || ""),
    slug: String(raw.slug || ""),
    name: String(raw.name || ""),
    description: String(raw.description || ""),
    longDescription: String(raw.longDescription || raw.description || ""),
    iconName,
    image: String(raw.image || "/categories/web-development.svg"),
    courseCountDisplay: Number(raw.courseCount || raw.courseCountDisplay || 0),
    featuredTopics: Array.isArray(raw.featuredTopics)
      ? (raw.featuredTopics as string[])
      : [],
  };
}

/**
 * Fetches active categories from backend REST API with fallback to static demo data
 */
export async function fetchCategoriesApi(options?: {
  search?: string;
}): Promise<Category[]> {
  try {
    const baseUrl = getBaseApiUrl();
    const query = options?.search
      ? `?search=${encodeURIComponent(options.search)}`
      : "";
    const res = await fetch(`${baseUrl}/api/v1/categories${query}`, {
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }

    const json = await res.json();
    const items = json?.data?.items || json?.data || [];
    if (Array.isArray(items) && items.length > 0) {
      return items.map((item: Record<string, unknown>) =>
        normalizeBackendCategory(item)
      );
    }
  } catch (err) {
    console.warn("[CATEGORY SERVICE] Falling back to local categories:", err);
  }

  return CATEGORIES;
}

/**
 * Fetches a single category by slug from backend REST API with fallback
 */
export async function fetchCategoryBySlugApi(
  slug: string
): Promise<Category | undefined> {
  if (!slug) return undefined;
  const decoded = decodeURIComponent(slug).trim().toLowerCase();
  const normalized = decoded.replace(/[\s_]+/g, "-");

  try {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(
      `${baseUrl}/api/v1/categories/${encodeURIComponent(normalized)}`,
      {
        cache: "no-store",
      }
    );

    if (res.ok) {
      const json = await res.json();
      if (json?.data) {
        return normalizeBackendCategory(json.data as Record<string, unknown>);
      }
    }
  } catch (err) {
    console.warn(`[CATEGORY SERVICE] Falling back for slug '${slug}':`, err);
  }

  return findCategoryBySlug(normalized) || findCategoryBySlug(slug);
}

// Synchronous exports for backward compatibility
export function getAllCategories(): Category[] {
  return CATEGORIES;
}

export function getPopularCategories(limit = 8): Category[] {
  return CATEGORIES.slice(0, limit);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return findCategoryBySlug(slug);
}

// Async API-first helpers
export async function getAllCategoriesAsync(): Promise<Category[]> {
  return fetchCategoriesApi();
}

export async function getPopularCategoriesAsync(limit = 8): Promise<Category[]> {
  const cats = await fetchCategoriesApi();
  return cats.slice(0, limit);
}

export async function getCategoryBySlugAsync(
  slug: string
): Promise<Category | undefined> {
  return fetchCategoryBySlugApi(slug);
}

export function searchCategories(
  query: string,
  source: Category[] = CATEGORIES
): Category[] {
  const q = query.trim().toLowerCase();
  if (!q) return source;
  return source.filter((cat) => {
    const hay = [
      cat.name,
      cat.description,
      cat.longDescription,
      ...cat.featuredTopics,
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}
