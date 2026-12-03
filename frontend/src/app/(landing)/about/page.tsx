import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Clock,
  Compass,
  Eye,
  Infinity as InfinityIcon,
  Layers,
  Sparkles,
} from "lucide-react";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { SectionHeading } from "@/components/common/SectionHeading";
import { Badge } from "@/components/ui/badge";
import { CallToActionSection } from "@/components/landing/home/CallToActionSection";
import { FadeInView } from "@/components/common/animations/FadeInView";
import { StaggerGrid, StaggerItem } from "@/components/common/animations/StaggerGrid";
import {
  OUR_VALUES,
  PLATFORM_STATS,
  TEAM_MEMBERS,
  WHY_CHOOSE_US,
} from "@/data/about";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Verdant Academy's mission, values, story, and the team building a calm, practical online learning platform.",
  openGraph: {
    title: "About Us | Verdant Academy",
    description:
      "Learn about Verdant Academy's mission, values, story, and leadership team.",
    type: "website",
  },
};

const BENEFIT_ICONS = {
  Award,
  Layers,
  Infinity: InfinityIcon,
  Clock,
} as const;

export default function AboutPage() {
  return (
    <div className="bg-white">
      {/* 1. About Hero */}
      <section className="border-b border-[#E5E7EB] bg-[#F9FAF9]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "About" }]}
          />
          <div className="mt-6 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <Badge>About Verdant Academy</Badge>
              <h1 className="text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl lg:leading-[1.15]">
                Calm, Practical Education for Modern Builders.
              </h1>
              <p className="text-base leading-relaxed text-[#6B7280] sm:text-lg">
                We partner with seasoned practitioners to turn hard-won industry experience into structured, distraction-free courses that respect your time and focus.
              </p>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-3 shadow-xs">
                <Image
                  src="/images/about-campus.svg"
                  alt="Verdant Academy structured learning environment"
                  width={600}
                  height={420}
                  priority
                  className="h-auto w-full rounded-[12px] border border-[#E5E7EB]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Our Story */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <FadeInView>
                <SectionHeading
                  badge="Our Story"
                  title="Built as an Antidote to Noisy Learning"
                />
              </FadeInView>
            </div>
            <FadeInView className="space-y-4 text-base leading-relaxed text-[#374151] lg:col-span-8">
              <p>
                Verdant Academy started in 2023 when a small group of engineers, product designers, and curriculum leads noticed a growing gap in online education: learners were overwhelmed by bloated video libraries, flashy dashboards, and shallow tutorials that skipped real-world trade-offs.
              </p>
              <p>
                We set out to build a quieter alternative—one modeled on thoughtful editorial design, clear syllabi, and courses taught exclusively by active practitioners. Every module is reviewed for clarity, pacing, and practical utility before launch.
              </p>
            </FadeInView>
          </div>
        </div>
      </section>

      {/* 3. Our Mission & 4. Our Vision */}
      <section className="border-y border-[#E5E7EB] bg-[#F9FAF9] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <StaggerGrid className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <StaggerItem>
              <div className="h-full rounded-[12px] border border-[#E5E7EB] bg-white p-8 transition-all duration-200 hover:border-[#D5E1D7] hover:shadow-xs">
                <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                  <Compass className="h-5 w-5" />
                </div>
                <h2 className="mt-5 text-2xl font-bold text-[#1F2937]">
                  Our Mission
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[#6B7280]">
                  To create clear, reliable, high-yield learning pathways that help engineers, designers, and managers build production software and lead modern digital teams with confidence.
                </p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="h-full rounded-[12px] border border-[#E5E7EB] bg-white p-8 transition-all duration-200 hover:border-[#D5E1D7] hover:shadow-xs">
                <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                  <Eye className="h-5 w-5" />
                </div>
                <h2 className="mt-5 text-2xl font-bold text-[#1F2937]">
                  Our Vision
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[#6B7280]">
                  A global community of self-directed learners who master high-leverage craft skills through durable concepts, realistic exercises, and transparent peer mentorship.
                </p>
              </div>
            </StaggerItem>
          </StaggerGrid>
        </div>
      </section>

      {/* 5. Platform Statistics */}
      <section className="border-b border-[#E5E7EB] bg-white py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <StaggerGrid className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {PLATFORM_STATS.map((stat) => (
              <StaggerItem key={stat.label}>
                <div className="rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-6 text-center transition-all duration-200 hover:border-[#D5E1D7] hover:bg-white hover:shadow-xs">
                  <p className="text-3xl font-bold text-[#1F2937]">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#6B8F71]">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-xs text-[#6B7280]">{stat.description}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* 6. Why Choose Us */}
      <section className="border-b border-[#E5E7EB] bg-[#F9FAF9] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeInView>
            <SectionHeading
              badge="Platform Strengths"
              title="Why Choose Verdant Academy"
              description="Four principles that differentiate our curriculum from typical video course marketplaces."
            />
          </FadeInView>
          <StaggerGrid className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_US.map((item) => {
              const Icon = BENEFIT_ICONS[item.iconName];
              return (
                <StaggerItem key={item.title}>
                  <div className="h-full rounded-[12px] border border-[#E5E7EB] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5E1D7] hover:shadow-xs">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-[#1F2937]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                      {item.description}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* 7. Our Values */}
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeInView>
            <SectionHeading
              badge="Core Principles"
              title="Our Values"
              description="Every curriculum review and product decision is guided by four enduring commitments."
            />
          </FadeInView>
          <StaggerGrid className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {OUR_VALUES.map((val, idx) => (
              <StaggerItem key={val.title}>
                <div className="flex gap-4 rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-6 transition-all duration-200 hover:border-[#D5E1D7] hover:bg-white hover:shadow-xs">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#6B8F71] text-xs font-bold text-white shadow-2xs">
                    0{idx + 1}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[#1F2937]">
                      {val.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#6B7280]">
                      {val.description}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* 8. Team Members */}
      <section className="border-t border-[#E5E7EB] bg-[#F9FAF9] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeInView>
            <SectionHeading
              badge="Leadership"
              title="Meet the Team Behind Verdant"
              description="Educators, engineers, and designers dedicated to raising the craft of online learning."
              align="center"
            />
          </FadeInView>
          <StaggerGrid className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM_MEMBERS.map((member) => (
              <StaggerItem key={member.id}>
                <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5E1D7] hover:shadow-xs">
                  <Image
                    src={member.image}
                    alt={member.name}
                    width={80}
                    height={80}
                    className="mx-auto h-20 w-20 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] object-cover"
                  />
                  <h3 className="mt-4 text-base font-semibold text-[#1F2937]">
                    {member.name}
                  </h3>
                  <p className="mt-0.5 flex items-center justify-center gap-1 text-xs font-medium text-[#6B8F71]">
                    <Sparkles className="h-3 w-3" />
                    {member.role}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#6B7280]">
                    {member.bio}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* 9. Page Pagination / Navigation Between Core Platform Pages */}
      <section className="border-t border-[#E5E7EB] bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 rounded-[8px] border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] transition-all hover:border-[#D5E1D7] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
            <span>Previous: Home</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/courses"
              className="inline-flex items-center rounded-[8px] border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] transition-all hover:border-[#D5E1D7] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
            >
              Explore Courses
            </Link>
            <Link
              href="/contact"
              className="group inline-flex items-center gap-2 rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] px-3.5 py-2 text-xs font-semibold text-[#3B5941] transition-all hover:bg-[#6B8F71] hover:text-white"
            >
              <span>Next: Contact Us</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* 10. Call To Action */}
      <FadeInView>
        <CallToActionSection />
      </FadeInView>
    </div>
  );
}
