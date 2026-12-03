import type { Category } from "@/types";

export const CATEGORIES: Category[] = [
  {
    id: "cat-1",
    slug: "web-development",
    name: "Web Development",
    description: "Modern full-stack frameworks, responsive layouts, and production web engineering.",
    longDescription:
      "Master modern web architecture from semantic HTML and Tailwind CSS to Next.js App Router, server components, and scalable API design through hands-on projects.",
    iconName: "Code2",
    image: "/categories/web-development.svg",
    courseCountDisplay: 84,
    featuredTopics: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Performance"],
  },
  {
    id: "cat-2",
    slug: "programming",
    name: "Programming",
    description: "Core software engineering, algorithms, TypeScript patterns, Python, and Rust.",
    longDescription:
      "Strengthen your foundational engineering skills with deep dives into clean architecture, type systems, systems programming, and practical automation.",
    iconName: "Terminal",
    image: "/categories/programming.svg",
    courseCountDisplay: 72,
    featuredTopics: ["TypeScript", "Python", "Rust", "Design Patterns", "Testing"],
  },
  {
    id: "cat-3",
    slug: "ui-ux-design",
    name: "UI/UX Design",
    description: "Design systems, typography, accessibility, and interactive interface craft.",
    longDescription:
      "Learn how top product designers build coherent design systems, conduct usability research, and craft calm, accessible digital interfaces.",
    iconName: "Palette",
    image: "/categories/ui-ux-design.svg",
    courseCountDisplay: 56,
    featuredTopics: ["Figma", "Design Systems", "Accessibility", "Typography", "Prototyping"],
  },
  {
    id: "cat-4",
    slug: "data-science",
    name: "Data Science",
    description: "Python analytics, SQL modeling, machine learning, and data visualization.",
    longDescription:
      "Transform raw datasets into clear decisions using SQL, pandas, statistical reasoning, and reproducible machine learning pipelines.",
    iconName: "BarChart3",
    image: "/categories/data-science.svg",
    courseCountDisplay: 64,
    featuredTopics: ["Python", "SQL", "Machine Learning", "Analytics", "Statistics"],
  },
  {
    id: "cat-5",
    slug: "digital-marketing",
    name: "Digital Marketing",
    description: "Organic growth, search strategy, content systems, and conversion analytics.",
    longDescription:
      "Build sustainable customer acquisition engines grounded in search intent, editorial content strategy, and measurable funnel analytics.",
    iconName: "Megaphone",
    image: "/categories/digital-marketing.svg",
    courseCountDisplay: 48,
    featuredTopics: ["SEO", "Content Strategy", "Growth Analytics", "Email Lifecycle", "Positioning"],
  },
  {
    id: "cat-6",
    slug: "business",
    name: "Business",
    description: "Product management, financial modeling, operations, and executive leadership.",
    longDescription:
      "Develop practical strategic thinking for product roadmaps, startup finance, cross-functional leadership, and calm team operations.",
    iconName: "Briefcase",
    image: "/categories/business.svg",
    courseCountDisplay: 59,
    featuredTopics: ["Product Strategy", "Financial Modeling", "Leadership", "Operations", "Pricing"],
  },
  {
    id: "cat-7",
    slug: "photography",
    name: "Photography",
    description: "Natural light composition, studio product photography, and clean editing.",
    longDescription:
      "Refine your visual eye with structured lessons on natural lighting, lens selection, minimalist studio setups, and color-accurate post-processing.",
    iconName: "Camera",
    image: "/categories/photography.svg",
    courseCountDisplay: 34,
    featuredTopics: ["Natural Light", "Product Studio", "Composition", "Color Grading", "Portraits"],
  },
  {
    id: "cat-8",
    slug: "personal-development",
    name: "Personal Development",
    description: "Deep focus systems, clear communication, and sustainable career habits.",
    longDescription:
      "Replace burnout with intentional focus routines, structured note-taking, and clear written and verbal communication skills.",
    iconName: "Sparkles",
    image: "/categories/personal-development.svg",
    courseCountDisplay: 41,
    featuredTopics: ["Deep Work", "Communication", "Habit Design", "Writing", "Career Strategy"],
  },
  {
    id: "cat-9",
    slug: "ai-automation",
    name: "AI & Automation",
    description: "Applied LLM workflows, evaluation pipelines, and reliable agent tooling.",
    longDescription:
      "Design production-ready AI features with structured outputs, retrieval workflows, evaluation benchmarks, and deterministic fallbacks.",
    iconName: "Cpu",
    image: "/categories/ai-automation.svg",
    courseCountDisplay: 38,
    featuredTopics: ["LLM Engineering", "Workflows", "Evaluation", "Python Automation", "APIs"],
  },
  {
    id: "cat-10",
    slug: "cybersecurity",
    name: "Cybersecurity",
    description: "Zero-trust cloud architecture, threat modeling, and incident response.",
    longDescription:
      "Protect modern applications and cloud infrastructure using practical security engineering, identity controls, and incident playbooks.",
    iconName: "ShieldCheck",
    image: "/categories/cybersecurity.svg",
    courseCountDisplay: 29,
    featuredTopics: ["Zero Trust", "Cloud Security", "AppSec", "Incident Response", "IAM"],
  },
];

export function getCategoryBySlug(slug: string): Category | undefined {
  if (!slug) return undefined;
  const decoded = decodeURIComponent(slug).trim().toLowerCase();
  const normalized = decoded.replace(/[\s_]+/g, "-");
  return CATEGORIES.find(
    (category) =>
      category.slug === slug ||
      category.slug === normalized ||
      category.slug.toLowerCase() === decoded ||
      category.name.toLowerCase() === decoded ||
      category.id === slug
  );
}

