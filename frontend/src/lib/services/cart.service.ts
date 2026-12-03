import type { Course } from "@/types";

export interface CartItemDto {
  courseId: string;
  title: string;
  slug: string;
  price: number;
  originalPrice?: number;
  thumbnail?: string;
  level?: string;
  instructor?: { name: string; email?: string };
  isEnrolled?: boolean;
  isAvailable?: boolean;
  addedAt?: string;
}

export interface CartCouponDto {
  code: string;
  discountType?: "percentage" | "fixed";
  discountValue?: number;
  discountPercent?: number;
  discountAmount?: number;
  isValid?: boolean;
  reason?: string;
}

export interface CartDataDto {
  items: CartItemDto[];
  itemCount: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
  coupon?: CartCouponDto | null;
  appliedCouponCode?: string | null;
}

export function cartItemToCourse(item: CartItemDto): Course {
  return {
    id: String(item.courseId),
    slug: item.slug || "",
    title: item.title,
    subtitle: "",
    description: "",
    longDescription: [],
    thumbnail: item.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg",
    instructorId: "",
    instructorName: item.instructor?.name || "Instructor",
    instructorSlug: item.instructor?.name
      ? item.instructor.name.toLowerCase().replace(/\s+/g, "-")
      : "instructor",
    instructorImage: "/instructors/elena-vance.svg",
    instructorTitle: "Instructor",
    categorySlug: "web-development",
    categoryName: "Course",
    price: Number(item.price || 0),
    originalPrice: Number(item.originalPrice || item.price || 0),
    rating: 4.8,
    reviewCount: 0,
    studentsCount: 0,
    durationHours: 10,
    durationLabel: "10 hours",
    lessonsCount: 12,
    level: (item.level as "Beginner" | "Intermediate" | "Advanced") || "Beginner",
    language: "English",
    lastUpdated: "Recently",
    tags: [],
    learningOutcomes: [],
    requirements: [],
    curriculum: [],
    status: "Published",
    isFeatured: false,
    isBestSeller: false,
    isNew: false,
  };
}

async function requestCart<T = CartDataDto>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`/api/v1/cart${endpoint}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const errorMsg =
      json?.message ||
      (json?.errors && json.errors[0]) ||
      `Request failed with status ${res.status}`;
    throw new Error(errorMsg);
  }

  return (json?.data !== undefined ? json.data : json) as T;
}

export const cartService = {
  async getCart(): Promise<CartDataDto> {
    return requestCart<CartDataDto>("");
  },

  async addItem(courseId: string): Promise<CartDataDto> {
    return requestCart<CartDataDto>("/items", {
      method: "POST",
      body: JSON.stringify({ courseId }),
    });
  },

  async removeItem(courseId: string): Promise<CartDataDto> {
    return requestCart<CartDataDto>(`/items/${encodeURIComponent(courseId)}`, {
      method: "DELETE",
    });
  },

  async applyCoupon(code: string): Promise<CartDataDto> {
    return requestCart<CartDataDto>("/coupon", {
      method: "POST",
      body: JSON.stringify({ code: code.trim().toUpperCase() }),
    });
  },

  async removeCoupon(): Promise<CartDataDto> {
    return requestCart<CartDataDto>("/coupon", {
      method: "DELETE",
    });
  },

  async clearCart(): Promise<CartDataDto> {
    return requestCart<CartDataDto>("", {
      method: "DELETE",
    });
  },
};
