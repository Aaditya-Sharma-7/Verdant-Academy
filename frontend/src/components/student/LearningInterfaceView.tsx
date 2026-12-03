"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  FileText,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  Trash2,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStudent } from "@/providers/StudentProvider";
import { calculateCourseProgressPercent } from "@/lib/services/student.service";
import { cn } from "@/lib/utils";
import type { Course, Lesson } from "@/types";

interface LearningInterfaceViewProps {
  course: Course;
}

export function LearningInterfaceView({ course }: LearningInterfaceViewProps) {
  const {
    enrollments,
    notes,
    questions,
    toggleLessonComplete,
    refreshCourseProgress,
    setActiveLesson,
    addNote,
    deleteNote,
    addQuestion,
  } = useStudent();

  const [isTogglingLesson, setIsTogglingLesson] = useState(false);
  const [progressSyncError, setProgressSyncError] = useState<string | null>(null);

  useEffect(() => {
    if (!/^[0-9a-fA-F]{24}$/.test(course.id)) return;
    let active = true;
    refreshCourseProgress(course.id)
      .then(() => {
        if (active) setProgressSyncError(null);
      })
      .catch((err) => {
        if (active) {
          setProgressSyncError(
            err instanceof Error ? err.message : "Failed to load saved progress."
          );
        }
      });
    return () => {
      active = false;
    };
  }, [course.id, refreshCourseProgress]);

  const enrollment = enrollments.find((e) => e.courseId === course.id);
  const completedIds = enrollment?.completedLessonIds ?? [];

  const allLessons: { lesson: Lesson; sectionId: string; sectionTitle: string }[] =
    useMemo(
      () =>
        course.curriculum.flatMap((sec) =>
          sec.lessons.map((lesson) => ({
            lesson,
            sectionId: sec.id,
            sectionTitle: sec.title,
          }))
        ),
      [course.curriculum]
    );

  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    enrollment?.currentLessonId ?? allLessons[0]?.lesson.id ?? ""
  );
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoPercent, setVideoPercent] = useState(35);
  const [playbackSpeed, setPlaybackSpeed] = useState<"1x" | "1.25x" | "1.5x">(
    "1x"
  );
  const [noteInput, setNoteInput] = useState("");
  const [questionInput, setQuestionInput] = useState("");

  const currentIdx = Math.max(
    0,
    allLessons.findIndex((item) => item.lesson.id === selectedLessonId)
  );
  const currentEntry = allLessons[currentIdx] ?? allLessons[0];
  const currentLesson = currentEntry?.lesson;

  const progressPercent = enrollment
    ? calculateCourseProgressPercent(course, enrollment)
    : 0;

  const isCurrentCompleted = currentLesson
    ? completedIds.includes(currentLesson.id)
    : false;

  const selectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setActiveLesson(course.id, lessonId);
    setVideoPercent(0);
    setIsPlaying(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentLesson || !noteInput.trim()) return;
    addNote(course.id, currentLesson.id, currentLesson.title, noteInput);
    setNoteInput("");
  };

  const handleAskQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentLesson || !questionInput.trim()) return;
    addQuestion(course.id, currentLesson.id, questionInput);
    setQuestionInput("");
  };

  const courseNotes = notes.filter((n) => n.courseId === course.id);
  const courseQuestions = questions.filter((q) => q.courseId === course.id);

  const sampleResources = [
    {
      name: `${course.slug}-starter-kit.zip`,
      size: "4.2 MB",
      type: "Starter Project",
    },
    {
      name: `${currentLesson?.title ?? "Module"} Reference Guide.pdf`,
      size: "1.1 MB",
      type: "PDF Cheat Sheet",
    },
  ];

  return (
    <div className="space-y-6">
      {progressSyncError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <span>Unable to sync saved progress: {progressSyncError}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 bg-white text-xs"
            onClick={() => {
              setProgressSyncError(null);
              void refreshCourseProgress(course.id).catch((err) =>
                setProgressSyncError(
                  err instanceof Error ? err.message : "Failed to load saved progress."
                )
              );
            }}
          >
            Retry Sync
          </Button>
        </div>
      )}
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E5E7EB] bg-white px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/student/my-learning">
              <ArrowLeft className="h-4 w-4" />
              My Learning
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/student/classroom/${course.id}`}>Classroom</Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[#1F2937] sm:text-base">
              {course.title}
            </h1>
            <p className="text-xs text-[#6B7280]">
              {completedIds.length} of {allLessons.length} lessons completed ({progressPercent}%)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden w-36 items-center gap-2 sm:flex">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]">
              <div
                className="h-full rounded-full bg-[#6B8F71] transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-[#374151]">
              {progressPercent}%
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSidebarVisible((v) => !v)}
          >
            {sidebarVisible ? (
              <>
                <PanelRightClose className="h-4 w-4" />
                <span className="hidden md:inline">Hide Curriculum</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="h-4 w-4" />
                <span className="hidden md:inline">Show Curriculum</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left / Main Area */}
        <div
          className={cn(
            "space-y-6",
            sidebarVisible ? "lg:col-span-8" : "lg:col-span-12"
          )}
        >
          {/* Simulated Video Player */}
          <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-[#1F2937] text-white shadow-sm">
            <div className="relative flex aspect-video flex-col items-center justify-center bg-[#28323F] px-6 text-center">
              <Image
                src={course.thumbnail}
                alt={course.title}
                width={500}
                height={260}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15"
              />
              <div className="relative z-10 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? "Pause lesson" : "Play lesson"}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-[#6B8F71] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#587A5E]"
                >
                  {isPlaying ? (
                    <Pause className="h-7 w-7" />
                  ) : (
                    <Play className="ml-1 h-7 w-7" />
                  )}
                </button>
                <div className="space-y-1">
                  <Badge variant="solid" className="mb-1">
                    {currentEntry?.sectionTitle}
                  </Badge>
                  <p className="text-base font-semibold text-white sm:text-lg">
                    {currentLesson?.title}
                  </p>
                  <p className="text-xs text-[#D1D5DB]">
                    {isPlaying
                      ? `Playing simulated HD lesson at ${playbackSpeed}`
                      : "Paused · Click Play to resume lesson simulation"}
                  </p>
                </div>
              </div>
            </div>

            {/* Player Controls */}
            <div className="space-y-2 border-t border-[#374151] bg-[#1F2937] px-4 py-3">
              <input
                type="range"
                min={0}
                max={100}
                value={videoPercent}
                onChange={(e) => setVideoPercent(Number(e.target.value))}
                aria-label="Lesson video progress"
                className="h-1.5 w-full cursor-pointer accent-[#6B8F71]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D1D5DB]">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#A7C4AC]"
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    {isPlaying ? "Pause" : "Play"}
                  </button>
                  <span>
                    {videoPercent}% · {currentLesson?.duration ?? "15:00"}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    {(["1x", "1.25x", "1.5x"] as const).map((speed) => (
                      <button
                        key={speed}
                        type="button"
                        onClick={() => setPlaybackSpeed(speed)}
                        className={cn(
                          "rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium",
                          playbackSpeed === speed
                            ? "bg-[#6B8F71] text-white"
                            : "text-[#D1D5DB] hover:bg-[#374151]"
                        )}
                      >
                        {speed}
                      </button>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1">
                    <Volume2 className="h-3.5 w-3.5 text-[#6B8F71]" />
                    Captions
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Lesson Header & Navigation Controls */}
          <div className="flex flex-col gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#1F2937]">
                {currentLesson?.title}
              </h2>
              <p className="text-sm text-[#6B7280]">
                {currentLesson?.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentIdx <= 0}
                onClick={() => {
                  const prev = allLessons[currentIdx - 1];
                  if (prev) selectLesson(prev.lesson.id);
                }}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              <Button
                type="button"
                variant={isCurrentCompleted ? "secondary" : "default"}
                size="sm"
                disabled={isTogglingLesson || !currentLesson}
                onClick={async () => {
                  if (!currentLesson || isTogglingLesson) return;
                  setIsTogglingLesson(true);
                  try {
                    await toggleLessonComplete(course.id, currentLesson.id);
                    setProgressSyncError(null);
                  } catch (err) {
                    setProgressSyncError(
                      err instanceof Error ? err.message : "Failed to save progress."
                    );
                  } finally {
                    setIsTogglingLesson(false);
                  }
                }}
              >
                <CheckCircle2
                  className={cn(
                    "h-4 w-4",
                    isCurrentCompleted && "text-[#16A34A]"
                  )}
                />
                {isTogglingLesson
                  ? "Saving..."
                  : isCurrentCompleted
                    ? "Completed"
                    : "Mark as Complete"}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentIdx >= allLessons.length - 1}
                onClick={() => {
                  const next = allLessons[currentIdx + 1];
                  if (next) selectLesson(next.lesson.id);
                }}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Below Video Tabs: Overview, Notes, Resources, Q&A */}
          <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6">
            <Tabs defaultValue="overview">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="notes">
                  Notes ({courseNotes.length})
                </TabsTrigger>
                <TabsTrigger value="resources">
                  Resources ({sampleResources.length})
                </TabsTrigger>
                <TabsTrigger value="qa">
                  Q&amp;A ({courseQuestions.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4 pt-2">
                <div>
                  <h3 className="text-base font-semibold text-[#1F2937]">
                    About This Course
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#374151]">
                    {course.description}
                  </p>
                </div>
                <div className="rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                    Key Learning Outcomes
                  </p>
                  <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {course.learningOutcomes.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-[#374151]"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B8F71]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </TabsContent>

              <TabsContent value="notes" className="space-y-5 pt-2">
                <form onSubmit={handleSaveNote} className="space-y-3">
                  <Textarea
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder={`Write a study note for "${currentLesson?.title}"...`}
                    rows={3}
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={!noteInput.trim()}>
                      <Plus className="h-4 w-4" />
                      Save Note
                    </Button>
                  </div>
                </form>

                {courseNotes.length === 0 ? (
                  <p className="rounded-[8px] border border-dashed border-[#E5E7EB] p-5 text-center text-sm text-[#6B7280]">
                    No notes yet for this course. Capture key takeaways above.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {courseNotes.map((note) => (
                      <div
                        key={note.id}
                        className="flex items-start justify-between gap-3 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#6B8F71]">
                            {note.lessonTitle} · {note.createdAt}
                          </p>
                          <p className="mt-1 text-sm text-[#1F2937]">
                            {note.content}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteNote(note.id)}
                          aria-label="Delete note"
                          className="rounded-[6px] p-1.5 text-[#6B7280] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="resources" className="space-y-3 pt-2">
                {sampleResources.map((res) => (
                  <div
                    key={res.name}
                    className="flex items-center justify-between gap-3 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#1F2937]">
                          {res.name}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          {res.type} · {res.size}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        toast.success(`Simulated download started for ${res.name}`)
                      }
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </Button>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="qa" className="space-y-5 pt-2">
                <form onSubmit={handleAskQuestion} className="space-y-3">
                  <Textarea
                    value={questionInput}
                    onChange={(e) => setQuestionInput(e.target.value)}
                    placeholder="Ask a question about this lesson..."
                    rows={3}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!questionInput.trim()}
                    >
                      <MessageSquare className="h-4 w-4" />
                      Post Question
                    </Button>
                  </div>
                </form>

                {courseQuestions.length === 0 ? (
                  <p className="rounded-[8px] border border-dashed border-[#E5E7EB] p-5 text-center text-sm text-[#6B7280]">
                    No questions yet. Start a discussion above.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {courseQuestions.map((q) => (
                      <div
                        key={q.id}
                        className="space-y-2 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4"
                      >
                        <div className="flex items-center gap-2.5">
                          <Image
                            src={q.authorAvatar}
                            alt={q.authorName}
                            width={28}
                            height={28}
                            className="h-7 w-7 rounded-full border border-[#E5E7EB] object-cover"
                          />
                          <span className="text-xs font-semibold text-[#1F2937]">
                            {q.authorName}
                          </span>
                          <span className="text-xs text-[#6B7280]">
                            · {q.createdAt}
                          </span>
                        </div>
                        <p className="text-sm text-[#1F2937]">{q.question}</p>
                        {q.answer && (
                          <div className="rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] p-3 text-xs text-[#374151]">
                            <span className="font-semibold text-[#3B5941]">
                              Instructor Reply:{" "}
                            </span>
                            {q.answer}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Right Sidebar: Expandable Course Curriculum */}
        {sidebarVisible && (
          <aside className="lg:col-span-4">
            <div className="sticky top-20 rounded-[12px] border border-[#E5E7EB] bg-white p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1F2937]">
                  Course Curriculum
                </h2>
                <span className="text-xs font-medium text-[#6B8F71]">
                  {completedIds.length}/{allLessons.length} done
                </span>
              </div>

              <Accordion
                type="multiple"
                defaultValue={course.curriculum.map((s) => s.id)}
                className="space-y-2.5"
              >
                {course.curriculum.map((section) => (
                  <AccordionItem
                    key={section.id}
                    value={section.id}
                    className="px-3.5"
                  >
                    <AccordionTrigger className="py-3 text-sm">
                      {section.title}
                    </AccordionTrigger>
                    <AccordionContent className="pb-3">
                      <ul className="space-y-1.5">
                        {section.lessons.map((lesson) => {
                          const isDone = completedIds.includes(lesson.id);
                          const isCurrent = currentLesson?.id === lesson.id;
                          return (
                            <li key={lesson.id}>
                              <button
                                type="button"
                                onClick={() => selectLesson(lesson.id)}
                                className={cn(
                                  "flex w-full items-start justify-between gap-2.5 rounded-[8px] border p-2.5 text-left transition-colors",
                                  isCurrent
                                    ? "border-[#6B8F71] bg-[#EEF3EE]"
                                    : "border-transparent hover:bg-[#F9FAF9]"
                                )}
                              >
                                <span className="flex items-start gap-2">
                                  {isDone ? (
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                                  ) : (
                                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#9CA3AF]" />
                                  )}
                                  <span
                                    className={cn(
                                      "text-xs font-medium leading-snug",
                                      isCurrent
                                        ? "text-[#1F2937] font-semibold"
                                        : "text-[#374151]"
                                    )}
                                  >
                                    {lesson.title}
                                  </span>
                                </span>
                                <span className="shrink-0 text-[11px] text-[#6B7280]">
                                  {lesson.duration}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

