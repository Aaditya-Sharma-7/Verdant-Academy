import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";
import { getAllCourses } from "@/lib/services/course.service";
import { getAllCategories } from "@/lib/services/category.service";
import { getAllInstructors } from "@/lib/services/instructor.service";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_CONFIG.url;

  const staticRoutes = [
    "",
    "/courses",
    "/categories",
    "/instructors",
    "/about",
    "/contact",
    "/faq",
    "/privacy-policy",
    "/terms",
    "/refund-policy",
    "/become-instructor",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const courseRoutes = getAllCourses().map((course) => ({
    url: `${baseUrl}/courses/${course.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const categoryRoutes = getAllCategories().map((cat) => ({
    url: `${baseUrl}/categories/${cat.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const instructorRoutes = getAllInstructors().map((inst) => ({
    url: `${baseUrl}/instructors/${inst.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [
    ...staticRoutes,
    ...courseRoutes,
    ...categoryRoutes,
    ...instructorRoutes,
  ];
}

