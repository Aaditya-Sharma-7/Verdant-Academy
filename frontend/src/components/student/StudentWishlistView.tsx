"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RatingStars } from "@/components/common/RatingStars";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { useStore } from "@/context/StoreContext";
import { useCurrency } from "@/providers/CurrencyProvider";
import { COURSES } from "@/data/courses";
import type { Course } from "@/types";

export function StudentWishlistView() {
  const { formatPrice } = useCurrency();
  const {
    wishlistIds,
    wishlistCourses: savedCourses,
    toggleWishlist,
    addToCart,
    isInCart,
  } = useStore();
  const [confirmRemove, setConfirmRemove] = useState<Course | null>(null);

  const displaySavedCourses =
    savedCourses.length > 0
      ? savedCourses
      : wishlistIds.map((id) => {
          const match = COURSES.find((c) => c.id === id || c.slug === id);
          return (
            match || {
              ...COURSES[0],
              id,
              slug: id,
              title: "Saved Course",
              price: 49,
              originalPrice: 99,
              thumbnail: "/courses/modern-nextjs-fullstack-architecture.svg",
              instructorName: "Instructor",
              instructorImage: "/instructors/elena-vance.svg",
              categoryName: "Course",
              rating: 4.8,
              reviewCount: 15,
            }
          );
        });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Wishlist ({displaySavedCourses.length})
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Courses you saved to review or enroll in later.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/courses">Browse Catalog</Link>
        </Button>
      </div>

      {displaySavedCourses.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="Your wishlist is empty"
          description="Save courses while browsing the catalog so you can easily compare and enroll later."
          actionLabel="Explore Courses"
          actionHref="/courses"
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {displaySavedCourses.map((course) => {
            const inCart = isInCart(course.id);
            return (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(31,41,55,0.04)]"
              >
                <Link
                  href={`/courses/${course.slug}`}
                  className="aspect-video border-b border-[#E5E7EB] bg-[#F9FAF9]"
                >
                  <Image
                    src={course.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg"}
                    alt={course.title || "Course thumbnail"}
                    width={500}
                    height={260}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <RatingStars
                    rating={course.rating}
                    reviewCount={course.reviewCount}
                    size="sm"
                  />
                  <h2 className="mt-2 line-clamp-2 text-base font-semibold text-[#1F2937]">
                    <Link
                      href={`/courses/${course.slug}`}
                      className="hover:text-[#6B8F71]"
                    >
                      {course.title}
                    </Link>
                  </h2>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    {course.instructorName}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="flex items-baseline gap-2 border-t border-[#E5E7EB] pt-3">
                      <span className="text-lg font-bold text-[#1F2937]">
                        {formatPrice(course.price)}
                      </span>
                      {course.originalPrice > course.price && (
                        <span className="text-xs text-[#6B7280] line-through">
                          {formatPrice(course.originalPrice)}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex gap-2">
                      {inCart ? (
                        <Button asChild size="sm" variant="secondary" className="flex-1">
                          <Link href="/student/cart">In Cart · View</Link>
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => addToCart(course.id, course.title, course)}
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          Add to Cart
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`Remove ${course.title} from wishlist`}
                        onClick={() => setConfirmRemove(course)}
                        className="text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(confirmRemove)}
        onOpenChange={(open) => !open && setConfirmRemove(null)}
        title="Remove from wishlist?"
        description={`Remove "${confirmRemove?.title ?? ""}" from your saved courses?`}
        confirmLabel="Remove"
        variant="destructive"
        onConfirm={() => {
          if (confirmRemove) {
            toggleWishlist(confirmRemove.id, confirmRemove.title);
          }
        }}
      />
    </div>
  );
}

