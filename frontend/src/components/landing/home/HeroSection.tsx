"use client";

import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, CheckCircle2, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  heroContainerVariants,
  heroItemVariants,
  EASING_OUT,
} from "@/lib/animations";

export function HeroSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden border-b border-[#E5E7EB] dark:border-[#282E38] bg-[#F9FAF9] dark:bg-[#0F1216] pt-12 sm:pt-16 md:pt-20 lg:pt-24 pb-0">
      {/* Decorative ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 h-96 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#6B8F71]/15 dark:from-[#6B8F71]/20 via-transparent to-transparent opacity-80"
      />

      {/* Main Hero Header Content */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          variants={shouldReduceMotion ? undefined : heroContainerVariants}
          initial={shouldReduceMotion ? undefined : "hidden"}
          animate={shouldReduceMotion ? undefined : "visible"}
          className="space-y-6"
        >
          {/* Subtitle Badge */}
          <motion.div
            variants={shouldReduceMotion ? undefined : heroItemVariants}
            className="flex justify-center"
          >
            <Badge
              variant="outline"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D5E1D7] dark:border-[#2E3B32] bg-[#EEF3EE]/80 dark:bg-[#1E2721]/80 px-3.5 py-1 text-xs font-semibold text-[#3B5941] dark:text-[#A7D0AE] backdrop-blur-xs shadow-2xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#6B8F71] dark:text-[#8EB495]" />
              <span>Learn New Skills. Build Your Future.</span>
            </Badge>
          </motion.div>

          {/* Bold Headline with selected words highlighted in green */}
          <motion.h1
            variants={shouldReduceMotion ? undefined : heroItemVariants}
            className="text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-white sm:text-5xl md:text-6xl lg:text-[62px] lg:leading-[1.12]"
          >
            Learn{" "}
            <span className="text-[#6B8F71] dark:text-[#8EB495]">
              Practical Skills
            </span>{" "}
            That Move Your{" "}
            <span className="text-[#6B8F71] dark:text-[#8EB495]">
              Career Forward
            </span>
            .
          </motion.h1>

          {/* Short Description */}
          <motion.p
            variants={shouldReduceMotion ? undefined : heroItemVariants}
            className="mx-auto max-w-2xl text-base leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] sm:text-lg md:text-xl"
          >
            Explore expert-led masterclasses, develop in-demand digital
            expertise, and advance your professional journey with practical,
            project-driven learning.
          </motion.p>

          {/* Two CTA Buttons */}
          <motion.div
            variants={shouldReduceMotion ? undefined : heroItemVariants}
            className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row sm:gap-4"
          >
            <Button
              asChild
              size="lg"
              className="group h-12 w-full rounded-[10px] bg-[#6B8F71] px-7 text-sm font-semibold text-white shadow-md shadow-[#6B8F71]/20 transition-all duration-200 hover:bg-[#58785E] hover:shadow-lg sm:w-auto active:scale-[0.98]"
            >
              <Link href="/courses">
                Explore Courses
                <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-12 w-full rounded-[10px] border-[#D5E1D7] dark:border-[#3E4654] bg-white/90 dark:bg-[#1A1E24]/90 px-6 text-sm font-medium text-[#374151] dark:text-[#F3F4F6] backdrop-blur-xs transition-all duration-200 hover:bg-[#F9FAF9] dark:hover:bg-[#222730] hover:border-[#6B8F71]/50 sm:w-auto active:scale-[0.98]"
            >
              <Link href="/become-instructor">Become an Instructor</Link>
            </Button>
          </motion.div>

          {/* Trust / Social Proof Indicators */}
          <motion.div
            variants={shouldReduceMotion ? undefined : heroItemVariants}
            className="flex flex-wrap items-center justify-center gap-6 pt-3 text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] sm:gap-8"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#D5E1D7] dark:border-[#2E3B32] bg-[#EEF3EE] dark:bg-[#1E2721] text-[#4B6B50] dark:text-[#A7D0AE]">
                <Star className="h-3.5 w-3.5 fill-[#6B8F71] text-[#6B8F71] dark:fill-[#8EB495] dark:text-[#8EB495]" />
              </span>
              <span>
                <strong className="font-semibold text-[#1F2937] dark:text-white">
                  4.9/5
                </strong>{" "}
                rating from 10k+ learners
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#D5E1D7] dark:border-[#2E3B32] bg-[#EEF3EE] dark:bg-[#1E2721] text-[#4B6B50] dark:text-[#A7D0AE]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#6B8F71] dark:text-[#8EB495]" />
              </span>
              <span>
                <strong className="font-semibold text-[#1F2937] dark:text-white">
                  100%
                </strong>{" "}
                self-paced & mentor-backed
              </span>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Large Lower Background Image Blended Naturally via Gradient Overlays */}
      <motion.div
        initial={shouldReduceMotion ? undefined : { opacity: 0, y: 20 }}
        animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 0.6, delay: 0.25, ease: EASING_OUT }
        }
        className="relative mx-auto mt-10 w-full overflow-hidden sm:mt-14"
      >
        <div className="relative h-[260px] w-full sm:h-[380px] md:h-[480px] lg:h-[560px]">
          <Image
            src="/images/hero-education-bg.jpg"
            alt="Verdant Academy modern online learning environment with study desk and course platform"
            fill
            priority
            className="object-cover object-top sm:object-center transform scale-100 dark:brightness-[0.85] dark:contrast-[1.05]"
            sizes="100vw"
          />

          {/* Top Gradient Overlay: seamlessly blends top edge into section background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#F9FAF9] via-[#F9FAF9]/75 to-transparent dark:from-[#0F1216] dark:via-[#0F1216]/80 dark:to-transparent sm:h-52 md:h-64"
          />

          {/* Bottom Gradient Overlay: blends bottom edge into following section */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#F9FAF9] via-[#F9FAF9]/80 to-transparent dark:from-[#0F1216] dark:via-[#0F1216]/85 dark:to-transparent sm:h-44 md:h-56"
          />

          {/* Side Subtle Vignettes: softens side edges on ultrawide screens */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 hidden w-28 bg-gradient-to-r from-[#F9FAF9]/90 to-transparent dark:from-[#0F1216]/90 dark:to-transparent md:block lg:w-48"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-28 bg-gradient-to-l from-[#F9FAF9]/90 to-transparent dark:from-[#0F1216]/90 dark:to-transparent md:block lg:w-48"
          />

          {/* Dark Mode Mood Tint */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-transparent dark:bg-[#0F1216]/25"
          />

          {/* Integrated Floating Context Pill Bar inside max-w-5xl */}
          <div className="absolute bottom-6 left-0 right-0 mx-auto max-w-5xl px-4 sm:bottom-10 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 rounded-full border border-[#D5E1D7]/90 dark:border-[#282E38]/90 bg-white/90 dark:bg-[#1A1E24]/90 px-4 py-2 backdrop-blur-md shadow-xs">
                <span className="flex h-2 w-2 rounded-full bg-[#6B8F71] animate-pulse" />
                <span className="text-xs font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
                  Interactive Digital Curricula
                </span>
                <span className="hidden text-[11px] text-[#6B7280] dark:text-[#9CA3AF] sm:inline">
                  · Next.js, AI, Design Systems & Cloud
                </span>
              </div>

              <Link
                href="/courses"
                className="hidden items-center gap-1.5 rounded-full border border-[#D5E1D7]/90 dark:border-[#282E38]/90 bg-white/90 dark:bg-[#1A1E24]/90 px-4 py-2 text-xs font-medium text-[#374151] dark:text-[#E5E7EB] backdrop-blur-md shadow-xs transition-colors hover:bg-white dark:hover:bg-[#222730] hover:text-[#6B8F71] dark:hover:text-[#A7D0AE] sm:inline-flex"
              >
                <span>Browse All Masterclasses</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
