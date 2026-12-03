"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BookOpen, Clock, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RatingStars } from "@/components/common/RatingStars";
import { useStore } from "@/context/StoreContext";
import { useCurrency } from "@/providers/CurrencyProvider";
import { calculateDiscount, cn } from "@/lib/utils";
import type { Course } from "@/types";

interface CourseCardProps {
  course: Course;
  className?: string;
}

export function CourseCard({ course, className }: CourseCardProps) {
  const { isWishlisted, toggleWishlist } = useStore();
  const { formatPrice } = useCurrency();
  const saved = isWishlisted(course.id);
  const discount = calculateDiscount(course.originalPrice, course.price);

  const fallbackImg = "/courses/modern-nextjs-fullstack-architecture.svg";
  const [imgSrc, setImgSrc] = useState<string>(
    course.thumbnail?.trim() || fallbackImg
  );
  const [imgError, setImgError] = useState(false);

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(31,41,55,0.04)] transition-all duration-200 ease-out hover:-translate-y-1 hover:border-[#D5E1D7] hover:shadow-[0_10px_25px_rgba(31,41,55,0.08)]",
        className
      )}
    >
      {/* Thumbnail */}
      <div className="relative aspect-[16/9] overflow-hidden border-b border-[#E5E7EB] bg-[#F9FAF9]">
        <Link href={`/courses/${course.slug}`} className="block h-full w-full">
          {!imgError ? (
            <Image
              src={imgSrc}
              alt={course.title || "Course"}
              width={500}
              height={260}
              unoptimized={imgSrc.endsWith(".svg")}
              onError={() => {
                if (imgSrc !== fallbackImg) {
                  setImgSrc(fallbackImg);
                } else {
                  setImgError(true);
                }
              }}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#EEF3EE] text-[#6B8F71]">
              <BookOpen className="h-10 w-10 opacity-70" />
            </div>
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary" className="bg-white/95 backdrop-blur-xs">
            {course.level}
          </Badge>
          {discount > 0 && (
            <Badge variant="solid">{discount}% OFF</Badge>
          )}
          {course.price === 0 && (
            <Badge variant="success">Free</Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(course.id, course.title, course)}
          aria-label={saved ? `Remove ${course.title} from wishlist` : `Add ${course.title} to wishlist`}
          className={cn(
            "absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-[8px] border transition-colors",
            saved
              ? "border-[#6B8F71] bg-[#6B8F71] text-white"
              : "border-[#E5E7EB] bg-white/95 text-[#374151] hover:border-[#D5E1D7] hover:bg-[#EEF3EE] hover:text-[#3B5941]"
          )}
        >
          <Heart className={cn("h-4 w-4", saved && "fill-current")} />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
          <Link
            href={`/categories/${course.categorySlug}`}
            className="font-medium text-[#6B8F71] hover:underline"
          >
            {course.categoryName}
          </Link>
          <RatingStars
            rating={course.rating}
            reviewCount={course.reviewCount}
            size="sm"
          />
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-base font-semibold leading-snug text-[#1F2937] transition-colors group-hover:text-[#374151]">
          <Link href={`/courses/${course.slug}`}>{course.title}</Link>
        </h3>

        <div className="mt-3 flex items-center gap-2.5">
          <Image
            src={course.instructorImage?.trim() || "/instructors/elena-vance.svg"}
            alt={course.instructorName || "Instructor"}
            width={28}
            height={28}
            className="h-7 w-7 rounded-full border border-[#E5E7EB] bg-[#EEF3EE] object-cover"
          />
          <Link
            href={`/instructors/${course.instructorSlug || "instructor"}`}
            className="truncate text-xs font-medium text-[#6B7280] hover:text-[#1F2937]"
          >
            {course.instructorName || "Instructor"}
          </Link>
        </div>

        <div className="mt-4 flex items-center gap-4 text-xs text-[#6B7280]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#6B8F71]" />
            {course.durationLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-[#6B8F71]" />
            {course.lessonsCount} lessons
          </span>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between border-t border-[#E5E7EB] pt-3.5">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-[#1F2937]">
                {formatPrice(course.price)}
              </span>
              {course.originalPrice > course.price && (
                <span className="text-xs text-[#6B7280] line-through">
                  {formatPrice(course.originalPrice)}
                </span>
              )}
            </div>
            {course.isBestSeller && (
              <Badge variant="default" className="text-[11px]">
                Best Seller
              </Badge>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button asChild size="sm" className="w-full">
              <Link href={`/courses/${course.slug}`}>View Course</Link>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={saved ? "secondary" : "outline"}
              onClick={() => toggleWishlist(course.id, course.title, course)}
              className="w-full"
            >
              <Heart className={cn("h-3.5 w-3.5", saved && "fill-[#6B8F71] text-[#6B8F71]")} />
              {saved ? "Wishlisted" : "Wishlist"}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

