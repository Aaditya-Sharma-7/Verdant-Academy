"use client";

import React from "react";
import Image from "next/image";
import {
  Award,
  Calendar,
  Clock,
  Download,
  Globe,
  Heart,
  Infinity as InfinityIcon,
  Play,
  ShoppingBag,
  Smartphone,
  Users,
} from "lucide-react";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { RatingStars } from "@/components/common/RatingStars";
import { InstructorAvatar } from "@/components/landing/courses/InstructorAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { calculateDiscount, cn, formatShortDate } from "@/lib/utils";
import type { Course, Lesson } from "@/types";

interface CourseHeroSectionProps {
  course: Course;
  formatPrice: (amountInINR: number) => string;
  inCart: boolean;
  saved: boolean;
  onAddToCart: () => void | boolean | Promise<boolean>;
  onBuyNow: () => void | Promise<void>;
  onToggleWishlist: () => void;
  onOpenCartDrawer: () => void;
  onOpenPreview: (lesson?: Lesson) => void;
}

export function CourseHeroSection({
  course,
  formatPrice,
  inCart,
  saved,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onOpenCartDrawer,
  onOpenPreview,
}: CourseHeroSectionProps) {
  const discount = calculateDiscount(course.originalPrice, course.price);
  const safeRating = Number(course.rating ?? 0);
  const safeStudentsCount = Number(course.studentsCount ?? 0);
  const safeReviewCount = Number(course.reviewCount ?? 0);

  return (
    <section className="border-b border-[#E5E7EB] bg-[#F9FAF9]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Courses", href: "/courses" },
            {
              label: course.categoryName,
              href: `/categories/${course.categorySlug}`,
            },
            { label: course.title },
          ]}
        />

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Hero Info */}
          <div className="space-y-5 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{course.categoryName}</Badge>
              <Badge variant="secondary">{course.level}</Badge>
              {course.isBestSeller && <Badge variant="solid">Best Seller</Badge>}
              {course.isNew && <Badge variant="outline">New</Badge>}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-4xl">
              {course.title}
            </h1>

            {course.subtitle && (
              <p className="text-base leading-relaxed text-[#374151] sm:text-lg">
                {course.subtitle}
              </p>
            )}

            <p className="text-sm leading-relaxed text-[#6B7280] sm:text-base">
              {course.description}
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 text-sm text-[#374151]">
              {safeReviewCount > 0 || safeRating > 0 ? (
                <RatingStars
                  rating={safeRating}
                  reviewCount={safeReviewCount}
                  size="md"
                />
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5E1D7] bg-[#EEF3EE] px-2.5 py-0.5 text-xs font-medium text-[#3B5941]">
                  Newly Launched
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 text-[#6B7280]">
                <Users className="h-4 w-4 text-[#6B8F71]" />
                {safeStudentsCount.toLocaleString()}{" "}
                {safeStudentsCount === 1 ? "student" : "students"} enrolled
              </span>

              <span className="inline-flex items-center gap-1.5 text-[#6B7280]">
                <Calendar className="h-4 w-4 text-[#6B8F71]" />
                Updated {course.lastUpdated || "Recently"}
              </span>

              {course.startDate && (
                <span className="inline-flex items-center gap-1.5 text-[#6B7280]">
                  <Calendar className="h-4 w-4 text-[#6B8F71]" />
                  Starts {formatShortDate(course.startDate)}
                </span>
              )}

              {course.expiresAt && (
                <span className="inline-flex items-center gap-1.5 text-[#6B7280]">
                  <Clock className="h-4 w-4 text-[#6B8F71]" />
                  Valid until {formatShortDate(course.expiresAt)}
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 text-[#6B7280]">
                <Globe className="h-4 w-4 text-[#6B8F71]" />
                {course.language || "English"}
              </span>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <InstructorAvatar
                src={course.instructorImage}
                name={course.instructorName}
                size="sm"
              />
              <div>
                <p className="text-xs text-[#6B7280]">Created by</p>
                <a
                  href="#course-instructor"
                  className="text-sm font-semibold text-[#1F2937] hover:text-[#6B8F71]"
                >
                  {course.instructorName || "Instructor"}
                </a>
              </div>
            </div>
          </div>

          {/* Right Preview & Purchase Card */}
          <div className="lg:col-span-4">
            <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-sm">
              <div className="relative aspect-video bg-[#F9FAF9]">
                <Image
                  src={
                    course.thumbnail?.trim() ||
                    "/courses/modern-nextjs-fullstack-architecture.svg"
                  }
                  alt={course.title || "Course thumbnail"}
                  width={500}
                  height={260}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onOpenPreview()}
                  aria-label="Play course preview"
                  className="group absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#1F2937]/25 transition-colors hover:bg-[#1F2937]/35"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#6B8F71] shadow-md transition-transform group-hover:scale-105">
                    <Play className="ml-0.5 h-6 w-6 fill-current" />
                  </span>
                  <span className="rounded-[6px] bg-white/95 px-3 py-1 text-xs font-semibold text-[#1F2937] shadow-xs">
                    Preview This Course
                  </span>
                </button>
              </div>

              <div className="space-y-4 p-6">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="text-3xl font-bold text-[#1F2937]">
                    {formatPrice(course.price)}
                  </span>
                  {course.originalPrice > course.price && (
                    <>
                      <span className="text-base text-[#6B7280] line-through">
                        {formatPrice(course.originalPrice)}
                      </span>
                      <Badge variant="solid">{discount}% off</Badge>
                    </>
                  )}
                </div>

                <div className="space-y-2.5">
                  <Button
                    size="lg"
                    className="w-full"
                    onClick={() => {
                      if (inCart) {
                        onOpenCartDrawer();
                      } else {
                        onAddToCart();
                      }
                    }}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {inCart ? "View in Cart" : "Add to Cart"}
                  </Button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant="primaryDark"
                      onClick={onBuyNow}
                    >
                      Buy Now
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onToggleWishlist}
                    >
                      <Heart
                        className={cn(
                          "h-4 w-4",
                          saved && "fill-[#6B8F71] text-[#6B8F71]"
                        )}
                      />
                      {saved ? "Saved" : "Wishlist"}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-[#E5E7EB] pt-4 text-xs text-[#374151]">
                  <p className="font-semibold uppercase tracking-wider text-[#6B7280]">
                    This course includes
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2.5">
                      <Clock className="h-4 w-4 text-[#6B8F71]" />
                      <span>
                        {course.durationLabel || `${course.lessonsCount || 0} lessons`}{" "}
                        on-demand content
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <InfinityIcon className="h-4 w-4 text-[#6B8F71]" />
                      <span>
                        {course.expiresAt
                          ? `Course Access until ${formatShortDate(course.expiresAt)}`
                          : "Full Course Access"}
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Award className="h-4 w-4 text-[#6B8F71]" />
                      <span>Certificate of Completion</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Download className="h-4 w-4 text-[#6B8F71]" />
                      <span>Downloadable Resources &amp; Templates</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Smartphone className="h-4 w-4 text-[#6B8F71]" />
                      <span>Mobile and Desktop Access</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
