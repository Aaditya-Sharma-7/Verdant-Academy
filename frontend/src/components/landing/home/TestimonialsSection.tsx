"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { SectionHeading } from "@/components/common/SectionHeading";
import { TestimonialCard } from "@/components/common/TestimonialCard";
import { Button } from "@/components/ui/button";
import { TESTIMONIALS } from "@/data/reviews";
import { EASING_GENTLE } from "@/lib/animations";

export function TestimonialsSection() {
  const shouldReduceMotion = useReducedMotion();
  const pageSize = 3;
  const totalPages = Math.ceil(TESTIMONIALS.length / pageSize);
  const [page, setPage] = useState(0);

  const visible = TESTIMONIALS.slice(
    page * pageSize,
    page * pageSize + pageSize
  );

  return (
    <section className="border-t border-[#E5E7EB] bg-[#F9FAF9] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Student Stories"
          title="Trusted by Learners Advancing Their Craft"
          description="Hear how structured, distraction-free courses help practitioners apply new skills immediately at work."
          action={
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Previous testimonials"
                onClick={() =>
                  setPage((p) => (p - 1 + totalPages) % totalPages)
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Next testimonials"
                onClick={() => setPage((p) => (p + 1) % totalPages)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          }
        />

        <div className="relative mt-10 min-h-[220px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={shouldReduceMotion ? undefined : { opacity: 0, x: 18 }}
              animate={shouldReduceMotion ? undefined : { opacity: 1, x: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, x: -18 }}
              transition={
                shouldReduceMotion
                  ? undefined
                  : { duration: 0.28, ease: EASING_GENTLE }
              }
              className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {visible.map((item) => (
                <TestimonialCard key={item.id} testimonial={item} />
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-8 flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPage(idx)}
              aria-label={`Show testimonial group ${idx + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === page
                  ? "w-6 bg-[#6B8F71]"
                  : "w-2 bg-[#D1D5DB] hover:bg-[#9CA3AF]"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
