/**
 * Optional Development Seed Script: Categories and Demo Courses
 * Creates baseline categories and optional demo courses for local development.
 * Explicitly labeled as demo data.
 */
const mongoose = require("mongoose");
const { connectDatabase, disconnectDatabase } = require("../database/database");
const Category = require("../models/Category.model");
const Course = require("../models/Course.model");
const User = require("../models/User.model");
const { USER_ROLES, CATEGORY_STATUS, COURSE_STATUS, COURSE_LEVEL } = require("../config/constants.config");

const DEFAULT_CATEGORIES = [
  {
    name: "Web Development",
    slug: "web-development",
    description: "Modern full-stack frameworks, responsive layouts, and production web engineering.",
    longDescription:
      "Master modern web architecture from semantic HTML and Tailwind CSS to Next.js App Router, server components, and scalable API design through hands-on projects.",
    iconName: "Code2",
    image: "/categories/web-development.svg",
    order: 1,
    featuredTopics: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Performance"],
    status: CATEGORY_STATUS.ACTIVE,
  },
  {
    name: "Programming",
    slug: "programming",
    description: "Core software engineering, algorithms, TypeScript patterns, Python, and Rust.",
    longDescription:
      "Strengthen your foundational engineering skills with deep dives into clean architecture, type systems, systems programming, and practical automation.",
    iconName: "Terminal",
    image: "/categories/programming.svg",
    order: 2,
    featuredTopics: ["TypeScript", "Python", "Rust", "Design Patterns", "Testing"],
    status: CATEGORY_STATUS.ACTIVE,
  },
  {
    name: "UI/UX Design",
    slug: "ui-ux-design",
    description: "Design systems, typography, accessibility, and interactive interface craft.",
    longDescription:
      "Learn how top product designers build coherent design systems, conduct usability research, and craft calm, accessible digital interfaces.",
    iconName: "Palette",
    image: "/categories/ui-ux-design.svg",
    order: 3,
    featuredTopics: ["Figma", "Design Systems", "Accessibility", "Typography", "Prototyping"],
    status: CATEGORY_STATUS.ACTIVE,
  },
  {
    name: "Data Science",
    slug: "data-science",
    description: "Python analytics, SQL modeling, machine learning, and data visualization.",
    longDescription:
      "Transform raw datasets into clear decisions using SQL, pandas, statistical reasoning, and reproducible machine learning pipelines.",
    iconName: "BarChart3",
    image: "/categories/data-science.svg",
    order: 4,
    featuredTopics: ["Python", "SQL", "Machine Learning", "Analytics", "Statistics"],
    status: CATEGORY_STATUS.ACTIVE,
  },
  {
    name: "Digital Marketing",
    slug: "digital-marketing",
    description: "Organic growth, search strategy, content systems, and conversion analytics.",
    longDescription:
      "Build sustainable customer acquisition engines grounded in search intent, editorial content strategy, and measurable funnel analytics.",
    iconName: "Megaphone",
    image: "/categories/digital-marketing.svg",
    order: 5,
    featuredTopics: ["SEO", "Content Marketing", "Email Systems", "Analytics", "Brand Strategy"],
    status: CATEGORY_STATUS.ACTIVE,
  },
  {
    name: "Business & Finance",
    slug: "business-finance",
    description: "Financial modeling, unit economics, SaaS metrics, and venture fundamentals.",
    longDescription:
      "Understand the financial and operational mechanics that govern modern digital businesses, pricing strategies, and sustainable growth.",
    iconName: "Briefcase",
    image: "/categories/business-finance.svg",
    order: 6,
    featuredTopics: ["Financial Modeling", "Unit Economics", "SaaS Metrics", "Pricing", "Strategy"],
    status: CATEGORY_STATUS.ACTIVE,
  },
];

async function seedCategoriesAndDemoCourses() {
  console.log("==================================================");
  console.log("   Verdant Academy - Categories & Courses Seeder");
  console.log("==================================================");

  try {
    await connectDatabase();

    // 1. Seed Baseline Categories (Idempotent)
    let createdCats = 0;
    for (const catData of DEFAULT_CATEGORIES) {
      const existing = await Category.findOne({ slug: catData.slug });
      if (!existing) {
        await Category.create(catData);
        createdCats++;
      }
    }
    console.log(`[SEED CATEGORIES] Processed ${DEFAULT_CATEGORIES.length} baseline categories (${createdCats} created).`);

    // 2. Find or create default Instructor for demo courses
    let instructor = await User.findOne({ role: USER_ROLES.INSTRUCTOR });
    if (!instructor) {
      console.log("[SEED COURSES] No instructor found. Finding or creating baseline demo instructor.");
      instructor = await User.findOne({ email: "instructor@verdantacademy.com" });
    }

    if (instructor) {
      const webDevCat = await Category.findOne({ slug: "web-development" });
      if (webDevCat) {
        const demoSlug = "nextjs-fullstack-architecture";
        const existingCourse = await Course.findOne({ slug: demoSlug });

        if (!existingCourse) {
          await Course.create({
            title: "Next.js Full-Stack Architecture",
            slug: demoSlug,
            subtitle: "Build modern, accessible, high-performance web applications with Next.js App Router.",
            description:
              "A comprehensive masterclass on production Next.js architecture, server components, optimistic updates, and clean state patterns.",
            longDescription: [
              "Master modern React server components and client boundaries.",
              "Architect resilient data-fetching flows and caching tiers.",
              "Implement secure authentication and role authorization.",
            ],
            category: webDevCat._id,
            instructor: instructor._id,
            level: COURSE_LEVEL.INTERMEDIATE,
            language: "English",
            price: 79.99,
            originalPrice: 99.99,
            discount: 20,
            rating: 4.9,
            reviewCount: 38,
            studentsCount: 245,
            durationHours: 14,
            durationLabel: "14 hours",
            lessonsCount: 18,
            isFeatured: true,
            isBestSeller: true,
            isNewCourse: false,
            tags: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
            learningOutcomes: [
              "Build full-stack web applications with Next.js App Router",
              "Design production-ready server components and API routes",
              "Implement robust state management and role-based guards",
            ],
            requirements: [
              "Basic understanding of JavaScript and React",
              "Familiarity with HTML/CSS and basic web concepts",
            ],
            curriculum: [
              {
                id: "sec-1",
                title: "Section 1: Foundations & Architecture",
                lessons: [
                  {
                    id: "les-1-1",
                    title: "Welcome & Platform Architecture Overview",
                    duration: "8 mins",
                    durationMinutes: 8,
                    isFreePreview: true,
                    description: "High-level overview of modern Next.js server components.",
                  },
                  {
                    id: "les-1-2",
                    title: "Setting Up the App Router Workspace",
                    duration: "12 mins",
                    durationMinutes: 12,
                    isFreePreview: false,
                    description: "Scaffolding and directory architecture.",
                  },
                ],
              },
            ],
            status: COURSE_STATUS.PUBLISHED,
            publishedAt: new Date(),
          });
          console.log(`[SEED COURSES] Seeded demo published course: "${demoSlug}".`);
        } else {
          console.log(`[SEED COURSES] Demo course "${demoSlug}" already exists.`);
        }
      }
    }

    console.log("[SEED COMPLETE] Categories and Courses baseline ready.");
  } catch (err) {
    console.error("[SEED ERROR] Failed to seed categories and courses:", err);
    throw err;
  }
}

if (require.main === module) {
  seedCategoriesAndDemoCourses()
    .then(async () => {
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error(err);
      await disconnectDatabase();
      process.exit(1);
    });
}

module.exports = seedCategoriesAndDemoCourses;

