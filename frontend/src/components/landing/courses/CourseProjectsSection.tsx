import React from "react";
import { FolderGit2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CourseProject } from "@/types";

interface CourseProjectsSectionProps {
  projects?: CourseProject[];
}

export function CourseProjectsSection({
  projects,
}: CourseProjectsSectionProps) {
  if (!Array.isArray(projects) || projects.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#1F2937]">
          Project Showcase (Curriculum Roadmap)
        </h2>
        <p className="mt-1 text-sm text-[#6B7280]">
          Planned hands-on projects designed to solidify practical engineering skills as you progress through the modules.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {projects.map((project, idx) => (
          <div
            key={`${project.title}-${idx}`}
            className="flex flex-col justify-between rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-5"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#3B5941]">
                  <FolderGit2 className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-semibold text-[#1F2937]">
                  {project.title}
                </h3>
              </div>
              {project.description && (
                <p className="mt-2.5 text-xs leading-relaxed text-[#374151]">
                  {project.description}
                </p>
              )}
            </div>

            {Array.isArray(project.technologies) &&
              project.technologies.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {project.technologies.map((tech, tIdx) => (
                    <Badge key={tIdx} variant="outline" className="text-[11px]">
                      {tech}
                    </Badge>
                  ))}
                </div>
              )}
          </div>
        ))}
      </div>
    </section>
  );
}
