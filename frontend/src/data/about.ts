import type { TeamMember } from "@/types";
export { DEMO_COUPONS } from "./coupons";

export const PLATFORM_STATS = [
  { label: "Students", value: "10,000+", description: "Learners advancing their careers worldwide" },
  { label: "Courses", value: "500+", description: "Practical, project-driven curricula" },
  { label: "Expert Instructors", value: "100+", description: "Practitioners from leading teams" },
  { label: "Learning Categories", value: "50+", description: "Specialized topics and skill paths" },
];

export const WHY_CHOOSE_US = [
  {
    title: "Expert Instructors",
    description:
      "Learn directly from seasoned engineers, designers, analysts, and operators who build real products every day.",
    iconName: "Award" as const,
  },
  {
    title: "Practical Learning",
    description:
      "Every course centers on tangible projects, downloadable templates, and real architectural trade-offs—not passive slides.",
    iconName: "Layers" as const,
  },
  {
    title: "Lifetime Access",
    description:
      "Enroll once and revisit lessons, source code, and curriculum updates whenever your career or project needs a refresher.",
    iconName: "Infinity" as const,
  },
  {
    title: "Flexible Learning",
    description:
      "Move at your own calm, sustainable pace across desktop, tablet, and mobile with clear progress milestones.",
    iconName: "Clock" as const,
  },
];

export const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Explore Courses",
    description:
      "Browse curated categories, compare curriculum outlines, and watch free preview lessons before committing.",
  },
  {
    step: "02",
    title: "Enroll in Your Course",
    description:
      "Save favorites to your wishlist or add courses to your cart with transparent pricing and instant access.",
  },
  {
    step: "03",
    title: "Learn and Grow",
    description:
      "Follow structured modules at your own pace, apply skills to real projects, and earn a completion certificate.",
  },
];

export const OUR_VALUES = [
  {
    title: "Clarity Over Noise",
    description:
      "We design calm, distraction-free learning environments where typography, structure, and ideas take center stage.",
  },
  {
    title: "Craft & Rigor",
    description:
      "Every syllabus is reviewed for technical accuracy, practical applicability, and clean progression from fundamentals to mastery.",
  },
  {
    title: "Respect for Learners' Time",
    description:
      "Lessons stay concise and purposeful—no filler intros, artificial padding, or clickbait promises.",
  },
  {
    title: "Accessible Opportunity",
    description:
      "High-contrast interfaces, keyboard-friendly navigation, and free foundational courses help more people start without barriers.",
  },
];

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "tm-1",
    name: "Aaditya",
    role: "Founder & Platform Architect",
    bio: "Passionate about building calm, production-grade learning platforms and practical technical curricula.",
    image: "/instructors/claire-dubois.svg",
  },
];

