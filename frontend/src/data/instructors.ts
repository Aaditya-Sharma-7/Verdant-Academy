import type { Instructor } from "@/types";

export const INSTRUCTORS: Instructor[] = [
  {
    id: "inst-aaditya",
    slug: "aaditya",
    name: "Aaditya",
    title: "Platform Architect & Lead Instructor",
    shortBio:
      "Founder and Lead Architect at Verdant Academy. Designing practical, production-grade systems and technical curricula.",
    biography: [
      "Aaditya is the founder and platform architect at Verdant Academy, leading full-stack curriculum development and systems engineering.",
      "With deep expertise in modern web frameworks, distributed backends, and performance optimization, Aaditya emphasizes production-ready engineering practices.",
      "His teaching focuses on real-world engineering trade-offs, clean abstractions, and maintainable, scalable architecture."
    ],
    image: "/instructors/claire-dubois.svg",
    coverPattern: "grid",
    specialty: "Full-Stack Web Development & Architecture",
    skills: ["Next.js", "React", "Node.js", "TypeScript", "MongoDB", "System Design"],
    experienceYears: 8,
    experienceSummary: "Founder & Lead Architect at Verdant Academy; leads curriculum and platform engineering.",
    rating: 4.9,
    reviewCount: 120,
    studentsCount: 1450,
    coursesCount: 22,
    location: "India",
    socialLinks: {
      website: "http://localhost:3000",
      linkedin: "https://linkedin.com",
      github: "https://github.com",
      x: "https://x.com",
    },
    isTopInstructor: true,
  },
];

export function getInstructorBySlug(slug: string): Instructor | undefined {
  return INSTRUCTORS.find((inst) => inst.slug === slug);
}
