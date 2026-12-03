"use client";

import React from "react";
import { BookOpen, Play } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import type { CurriculumSection, Lesson, PlannedModule } from "@/types";

interface CourseCurriculumSectionProps {
  curriculum: CurriculumSection[];
  plannedModules?: PlannedModule[];
  lessonsCount: number;
  durationLabel?: string;
  onOpenPreview: (lesson: Lesson) => void;
}

export function CourseCurriculumSection({
  curriculum,
  plannedModules,
  lessonsCount,
  durationLabel,
  onOpenPreview,
}: CourseCurriculumSectionProps) {
  const totalCurriculumMinutes = curriculum.reduce((sum, sec) => {
    const lessons = Array.isArray(sec.lessons) ? sec.lessons : [];
    return (
      sum +
      lessons.reduce((lSum, l) => lSum + (Number(l.durationMinutes) || 0), 0)
    );
  }, 0);

  const resolvedDurationLabel =
    durationLabel && durationLabel.trim().length > 0
      ? durationLabel.trim()
      : totalCurriculumMinutes > 0
        ? totalCurriculumMinutes >= 60
          ? `${Math.floor(totalCurriculumMinutes / 60)}h ${totalCurriculumMinutes % 60}m`
          : `${totalCurriculumMinutes} min`
        : "Self-paced";

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937]">Course Content</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            {curriculum.length} {curriculum.length === 1 ? "section" : "sections"} ·{" "}
            {lessonsCount || 0} {lessonsCount === 1 ? "lesson" : "lessons"} ·{" "}
            {resolvedDurationLabel} total length
          </p>
        </div>
      </div>

      {curriculum.length > 0 ? (
        <Accordion
          type="multiple"
          defaultValue={[curriculum[0]?.id ?? "sec-1"]}
          className="mt-5 space-y-3"
        >
          {curriculum.map((section, sIdx) => {
            const sectionId = section.id || `sec-${sIdx + 1}`;
            const lessons = Array.isArray(section.lessons)
              ? section.lessons
              : [];
            const totalMinutes = lessons.reduce(
              (acc, l) => acc + (Number(l.durationMinutes) || 0),
              0
            );
            return (
              <AccordionItem key={sectionId} value={sectionId}>
                <AccordionTrigger>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                    <span>{section.title || `Section ${sIdx + 1}`}</span>
                    <span className="text-xs font-normal text-[#6B7280]">
                      {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"} ·{" "}
                      {totalMinutes} min
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="divide-y divide-[#E5E7EB] border-t border-[#E5E7EB]">
                    {lessons.map((lesson, lIdx) => {
                      const lessonId =
                        lesson.id || `les-${sIdx + 1}-${lIdx + 1}`;
                      return (
                        <li
                          key={lessonId}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div className="flex items-center gap-3">
                            <Play className="h-3.5 w-3.5 shrink-0 text-[#6B8F71]" />
                            <span className="text-sm font-medium text-[#1F2937]">
                              {lesson.title || `Lesson ${lIdx + 1}`}
                            </span>
                            {lesson.isFreePreview && (
                              <button
                                type="button"
                                onClick={() => onOpenPreview(lesson)}
                                className="rounded-[6px] border border-[#D5E1D7] bg-[#EEF3EE] px-2 py-0.5 text-[11px] font-medium text-[#3B5941] transition-colors hover:bg-[#6B8F71] hover:text-white"
                              >
                                Free Preview
                              </button>
                            )}
                          </div>
                          <span className="text-xs text-[#6B7280]">
                            {lesson.duration || "10m"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      ) : (
        <p className="mt-4 rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-5 text-sm text-[#6B7280]">
          Curriculum modules are being finalized for this course.
        </p>
      )}

      {Array.isArray(plannedModules) && plannedModules.length > 0 && (
        <div className="mt-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#1F2937]">
                Planned Curriculum Roadmap (Upcoming Modules)
              </h3>
              <p className="text-xs text-[#6B7280]">
                Upcoming syllabus topics planned for this course — not yet recorded.
              </p>
            </div>
            <Badge variant="outline">Upcoming Syllabus</Badge>
          </div>

          <Accordion type="multiple" className="space-y-2.5">
            {plannedModules.map((mod, mIdx) => (
              <AccordionItem key={`planned-${mIdx}`} value={`planned-${mIdx}`}>
                <AccordionTrigger>
                  <div className="flex flex-wrap items-center gap-2 text-left">
                    <span>{mod.title}</span>
                    <Badge variant="secondary" className="text-[10px]">
                      Planned
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 border-t border-[#E5E7EB] pt-3">
                    {mod.objective && (
                      <p className="text-xs text-[#374151]">
                        <strong className="text-[#1F2937]">Objective:</strong>{" "}
                        {mod.objective}
                      </p>
                    )}
                    {Array.isArray(mod.topics) && mod.topics.length > 0 && (
                      <ul className="space-y-1.5">
                        {mod.topics.map((topic, tIdx) => (
                          <li
                            key={tIdx}
                            className="flex items-center gap-2.5 text-sm text-[#374151]"
                          >
                            <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#6B8F71]" />
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {mod.exercise && (
                      <p className="rounded-[8px] border border-[#D5E1D7] bg-[#F9FAF9] px-3 py-2 text-xs text-[#3B5941]">
                        <strong>Practical Exercise:</strong> {mod.exercise}
                      </p>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      )}
    </section>
  );
}
