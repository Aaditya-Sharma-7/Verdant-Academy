import React from "react";
import { Database, Layers, Server, Code2 } from "lucide-react";
import type { CourseTechItem } from "@/types";

interface CourseTechStackSectionProps {
  courseTitle: string;
  courseSlug: string;
  techStack?: (string | CourseTechItem)[];
}

const MERN_DEFAULT_STACK: CourseTechItem[] = [
  {
    name: "MongoDB",
    role: "NoSQL Database",
    description: "Schema design, indexing, aggregation pipelines, and Mongoose ODM.",
  },
  {
    name: "Express.js",
    role: "Backend Framework",
    description: "RESTful API architecture, middleware, authentication, and validation.",
  },
  {
    name: "React",
    role: "Frontend Library",
    description: "Component architecture, hooks, state management, and responsive UI.",
  },
  {
    name: "Node.js",
    role: "JavaScript Runtime",
    description: "Server-side execution, async patterns, and scalable API services.",
  },
];

function getTechIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("mongo") || lower.includes("sql") || lower.includes("db")) {
    return <Database className="h-5 w-5 text-[#3B5941]" />;
  }
  if (lower.includes("express") || lower.includes("node") || lower.includes("api")) {
    return <Server className="h-5 w-5 text-[#3B5941]" />;
  }
  if (lower.includes("react") || lower.includes("next")) {
    return <Layers className="h-5 w-5 text-[#3B5941]" />;
  }
  return <Code2 className="h-5 w-5 text-[#3B5941]" />;
}

export function CourseTechStackSection({
  courseTitle,
  courseSlug,
  techStack,
}: CourseTechStackSectionProps) {
  const hasExplicitStack = Array.isArray(techStack) && techStack.length > 0;
  const isMernCourse =
    courseTitle.toLowerCase().includes("mern") ||
    courseSlug.toLowerCase().includes("mern");

  if (!hasExplicitStack && !isMernCourse) {
    return null;
  }

  const items: CourseTechItem[] = hasExplicitStack
    ? techStack.map((entry) =>
        typeof entry === "string" ? { name: entry } : entry
      )
    : MERN_DEFAULT_STACK;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#1F2937]">
          {isMernCourse ? "MERN Stack Technologies" : "Technologies Covered"}
        </h2>
        <p className="mt-1 text-sm text-[#6B7280]">
          Core tools and technologies you will work with throughout the course.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {items.map((tech, idx) => (
          <div
            key={`${tech.name}-${idx}`}
            className="flex items-start gap-3.5 rounded-[12px] border border-[#E5E7EB] bg-white p-4 transition-colors hover:border-[#D5E1D7]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#D5E1D7] bg-[#EEF3EE]">
              {getTechIcon(tech.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-[#1F2937]">
                  {tech.name}
                </h3>
                {tech.role && (
                  <span className="rounded-[6px] bg-[#F9FAF9] px-2 py-0.5 text-[11px] font-medium text-[#6B8F71]">
                    {tech.role}
                  </span>
                )}
              </div>
              {tech.description && (
                <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                  {tech.description}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
