"use client";

import React, { useState } from "react";
import { Check, Layers, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CourseCard } from "@/components/landing/courses/CourseCard";
import { CourseHeroSection } from "@/components/landing/courses/CourseHeroSection";
import { CourseTechStackSection } from "@/components/landing/courses/CourseTechStackSection";
import { CourseProjectsSection } from "@/components/landing/courses/CourseProjectsSection";
import { CourseCurriculumSection } from "@/components/landing/courses/CourseCurriculumSection";
import { CourseInstructorSection } from "@/components/landing/courses/CourseInstructorSection";
import { CourseReviewsSection } from "@/components/landing/courses/CourseReviewsSection";
import { CourseFaqSection } from "@/components/landing/courses/CourseFaqSection";
import { CourseEnrollmentCta } from "@/components/landing/courses/CourseEnrollmentCta";
import { CoursePreviewModal } from "@/components/modals/CoursePreviewModal";
import { useStore } from "@/context/StoreContext";
import { useCurrency } from "@/providers/CurrencyProvider";
import type { Course, Instructor, Lesson, Review } from "@/types";

interface CourseDetailClientProps {
  course: Course;
  instructor?: Instructor;
  reviews: Review[];
  relatedCourses: Course[];
}

export function CourseDetailClient({
  course,
  instructor,
  reviews,
  relatedCourses,
}: CourseDetailClientProps) {
  const { formatPrice } = useCurrency();
  const {
    addToCart,
    isInCart,
    toggleWishlist,
    isWishlisted,
    openDrawer,
  } = useStore();

  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);

  const inCart = isInCart(course.id);
  const saved = isWishlisted(course.id);

  const openLessonPreview = (lesson?: Lesson) => {
    setSelectedLesson(lesson ?? null);
    setPreviewOpen(true);
  };

  const handleAddToCart = () => addToCart(course.id, course.title, course);

  const handleBuyNow = async () => {
    if (inCart) {
      openDrawer("cart");
      return;
    }
    const ok = await addToCart(course.id, course.title, course);
    if (ok) {
      openDrawer("cart");
    }
  };

  const handleToggleWishlist = () =>
    toggleWishlist(course.id, course.title, course);

  const safeRating = Number(course?.rating ?? 0);
  const safeReviewCount = Number(course?.reviewCount ?? 0);
  const safeCurriculum = Array.isArray(course?.curriculum)
    ? course.curriculum
    : [];
  const safeLearningOutcomes = Array.isArray(course?.learningOutcomes)
    ? course.learningOutcomes
    : [];
  const safeRequirements = Array.isArray(course?.requirements)
    ? course.requirements
    : [];
  const safeLongDescription = Array.isArray(course?.longDescription)
    ? course.longDescription
    : [];

  return (
    <div className="bg-white">
      {/* 1. Hero Section & Purchase Card */}
      <CourseHeroSection
        course={course}
        formatPrice={formatPrice}
        inCart={inCart}
        saved={saved}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        onToggleWishlist={handleToggleWishlist}
        onOpenCartDrawer={() => openDrawer("cart")}
        onOpenPreview={openLessonPreview}
      />

      {/* Main Landing Content */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-12 lg:col-span-8">
            {/* Course Highlights */}
            {Array.isArray(course.tags) && course.tags.length > 0 && (
              <section className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] px-5 py-4">
                <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B8F71]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Highlights:
                </span>
                {course.tags.map((tag, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs font-medium">
                    {tag}
                  </Badge>
                ))}
              </section>
            )}

            {/* 2. Learning Outcomes */}
            {safeLearningOutcomes.length > 0 && (
              <section className="rounded-[12px] border border-[#D5E1D7] bg-[#F9FAF9] p-6 sm:p-8">
                <h2 className="text-xl font-bold text-[#1F2937]">
                  What You Will Learn
                </h2>
                <ul className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {safeLearningOutcomes.map((outcome, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-sm text-[#374151]"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF3EE] text-[#6B8F71]">
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      </span>
                      <span className="leading-relaxed">{outcome}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 3. Technologies (MERN Stack when relevant or explicit techStack) */}
            <CourseTechStackSection
              courseTitle={course.title}
              courseSlug={course.slug}
              techStack={course.techStack}
            />

            {/* 4. Real-World Projects (hidden cleanly if unavailable) */}
            <CourseProjectsSection projects={course.projects} />

            {/* 5. Expandable Curriculum */}
            <CourseCurriculumSection
              curriculum={safeCurriculum}
              plannedModules={course.plannedModules}
              lessonsCount={course.lessonsCount}
              durationLabel={course.durationLabel}
              onOpenPreview={openLessonPreview}
            />

            {/* 6. Prerequisites */}
            {safeRequirements.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-[#1F2937]">
                  Prerequisites &amp; Requirements
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {safeRequirements.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-[#374151]"
                    >
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6B8F71]" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Course Description */}
            {(safeLongDescription.length > 0 || course.description) && (
              <section>
                <h2 className="text-xl font-bold text-[#1F2937]">
                  Course Overview
                </h2>
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#374151] sm:text-base">
                  {safeLongDescription.length > 0 ? (
                    safeLongDescription.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))
                  ) : (
                    <p>{course.description}</p>
                  )}
                </div>
              </section>
            )}

            {/* 7. Instructor Profile (uses real DB instructor or static enrichment) */}
            <CourseInstructorSection course={course} instructor={instructor} />

            {/* 8. Student Reviews & Ratings (actual reviews only) */}
            <CourseReviewsSection
              rating={safeRating}
              reviewCount={safeReviewCount}
              reviews={reviews}
            />

            {/* 9. Course FAQs (hidden cleanly if unavailable) */}
            <CourseFaqSection faqs={course.faqs} />
          </div>

          {/* Right Sticky Course Snapshot */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24 space-y-4 rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1F2937]">
                <Layers className="h-4 w-4 text-[#6B8F71]" />
                Course Snapshot
              </div>
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Skill Level</dt>
                  <dd className="font-medium text-[#1F2937]">{course.level}</dd>
                </div>
                {course.durationLabel && (
                  <div className="flex justify-between">
                    <dt className="text-[#6B7280]">Total Duration</dt>
                    <dd className="font-medium text-[#1F2937]">
                      {course.durationLabel}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Lessons</dt>
                  <dd className="font-medium text-[#1F2937]">
                    {course.lessonsCount || 0}{" "}
                    {course.lessonsCount === 1 ? "lesson" : "lessons"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Language</dt>
                  <dd className="font-medium text-[#1F2937]">
                    {course.language || "English"}
                  </dd>
                </div>
              </dl>
              <Button
                className="w-full"
                onClick={() => {
                  if (!inCart) addToCart(course.id, course.title, course);
                  openDrawer("cart");
                }}
              >
                {inCart ? "Open Cart" : `Enroll · ${formatPrice(course.price)}`}
              </Button>
            </div>
          </aside>
        </div>

        {/* 10. Bottom Enrollment CTA */}
        <div className="mt-14">
          <CourseEnrollmentCta
            course={course}
            formatPrice={formatPrice}
            inCart={inCart}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onOpenCartDrawer={() => openDrawer("cart")}
          />
        </div>

        {/* Related Courses */}
        {relatedCourses.length > 0 && (
          <section className="mt-16 border-t border-[#E5E7EB] pt-12">
            <h2 className="text-2xl font-bold text-[#1F2937]">
              Related Courses You May Like
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedCourses.map((rel) => (
                <CourseCard key={rel.id} course={rel} />
              ))}
            </div>
          </section>
        )}
      </div>

      <CoursePreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        course={course}
        selectedLesson={selectedLesson}
      />
    </div>
  );
}
