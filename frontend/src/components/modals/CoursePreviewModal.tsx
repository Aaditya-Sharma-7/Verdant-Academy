"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Clock, Pause, Play, Volume2, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Course, Lesson } from "@/types";

interface CoursePreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course: Course;
  selectedLesson?: Lesson | null;
}

export function CoursePreviewModal({
  open,
  onOpenChange,
  course,
  selectedLesson,
}: CoursePreviewModalProps) {
  const freeLessons = course.curriculum
    .flatMap((s) => s.lessons)
    .filter((l) => l.isFreePreview);

  const [pickedLesson, setPickedLesson] = useState<Lesson | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const currentLesson =
    pickedLesson ?? selectedLesson ?? freeLessons[0] ?? course.curriculum[0]?.lessons[0] ?? null;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setPickedLesson(null);
      setIsPlaying(false);
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Free Course Preview</Badge>
            <span className="text-xs text-[#6B7280]">{course.categoryName}</span>
          </div>
          <DialogTitle className="pt-1 text-lg sm:text-xl">
            {currentLesson?.title ?? course.title}
          </DialogTitle>
          <DialogDescription>
            {course.title} · Taught by {course.instructorName}
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-[#1F2937] text-white">
          <div className="relative flex aspect-video flex-col items-center justify-center bg-[#28323F] px-6 text-center">
            <Image
              src={course.thumbnail}
              alt={course.title}
              width={500}
              height={260}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
            />
            <div className="relative z-10 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? "Pause preview video" : "Play preview video"}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-[#6B8F71] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#587A5E]"
              >
                {isPlaying ? (
                  <Pause className="h-7 w-7" />
                ) : (
                  <Play className="ml-1 h-7 w-7" />
                )}
              </button>
              <div className="space-y-1">
                <p className="text-sm font-medium text-white">
                  {isPlaying
                    ? `Playing simulated preview: ${currentLesson?.title ?? "Course Intro"}`
                    : "Click Play to watch simulated lesson preview"}
                </p>
                <p className="text-xs text-[#D1D5DB]">
                  {currentLesson?.description ?? course.subtitle}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#374151] bg-[#1F2937] px-4 py-2.5 text-xs text-[#D1D5DB]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#A7C4AC]"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? "Pause" : "Play"}
              </button>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {currentLesson?.duration ?? "12:00"}
              </span>
            </div>
            <span className="inline-flex items-center gap-1">
              <Volume2 className="h-3.5 w-3.5 text-[#6B8F71]" />
              HD 1080p · Captions On
            </span>
          </div>
        </div>

        {freeLessons.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Available Free Preview Lessons
            </p>
            <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {freeLessons.map((lesson) => {
                const isSelected = currentLesson?.id === lesson.id;
                return (
                  <Button
                    key={lesson.id}
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setPickedLesson(lesson);
                      setIsPlaying(true);
                    }}
                    className={`h-auto w-full justify-between px-3 py-2 text-left ${
                      isSelected
                        ? "border border-[#D5E1D7] bg-[#EEF3EE] text-[#1F2937]"
                        : "border border-transparent hover:bg-[#F9FAF9]"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6B8F71]" />
                      {lesson.title}
                    </span>
                    <span className="text-xs text-[#6B7280]">{lesson.duration}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
