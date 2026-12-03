"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Send,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import {
  saveQuizAttemptAnswer,
  submitQuizAttempt,
} from "@/lib/services/classroom.service";
import type { QuizAttemptDetail, QuizQuestion } from "@/types";

interface QuizAttemptPlayerProps {
  courseId: string;
  initialAttempt: QuizAttemptDetail;
  onExit: () => void;
  onAttemptUpdated?: (attempt: QuizAttemptDetail) => void;
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizAttemptPlayer({
  courseId,
  initialAttempt,
  onExit,
  onAttemptUpdated,
}: QuizAttemptPlayerProps) {
  const [attempt, setAttempt] = useState<QuizAttemptDetail>(initialAttempt);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(initialAttempt.remainingSeconds);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const autoSubmittedRef = useRef(false);

  const isFinished = attempt.status !== "in_progress";

  useEffect(() => {
    if (isFinished) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isFinished]);

  // Auto-submit when countdown reaches 0
  useEffect(() => {
    if (isFinished || secondsLeft > 0 || autoSubmittedRef.current) return;
    autoSubmittedRef.current = true;
    submitQuizAttempt(courseId, attempt.quizId, attempt.id)
      .then((updated) => {
        setAttempt(updated);
        onAttemptUpdated?.(updated);
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : "Auto-submission failed."
        );
      });
  }, [secondsLeft, isFinished, courseId, attempt.quizId, attempt.id, onAttemptUpdated]);

  const counts = useMemo(() => {
    let answered = 0;
    let marked = 0;
    for (const q of attempt.questions) {
      if ((q.selectedOptionIds || []).length > 0) answered += 1;
      if (q.markedForReview) marked += 1;
    }
    return {
      total: attempt.questions.length,
      answered,
      unanswered: attempt.questions.length - answered,
      marked,
    };
  }, [attempt.questions]);

  const currentQuestion: QuizQuestion | undefined =
    attempt.questions[currentIndex];

  const handleToggleOption = async (question: QuizQuestion, optionId: string) => {
    if (isFinished) return;
    const prevSelected = question.selectedOptionIds || [];
    const nextSelected =
      question.type === "multiple_select"
        ? prevSelected.includes(optionId)
          ? prevSelected.filter((id) => id !== optionId)
          : [...prevSelected, optionId]
        : [optionId];

    // Optimistic local update
    setAttempt((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === question.id ? { ...q, selectedOptionIds: nextSelected } : q
      ),
    }));

    setSavingId(question.id);
    setErrorMsg(null);
    try {
      const updated = await saveQuizAttemptAnswer(
        courseId,
        attempt.quizId,
        attempt.id,
        {
          questionId: question.id,
          selectedOptionIds: nextSelected,
          markedForReview: Boolean(question.markedForReview),
        }
      );
      setAttempt(updated);
      setSecondsLeft(updated.remainingSeconds);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save answer.");
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleReview = async (question: QuizQuestion) => {
    if (isFinished) return;
    const nextMarked = !question.markedForReview;
    setAttempt((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === question.id ? { ...q, markedForReview: nextMarked } : q
      ),
    }));

    try {
      const updated = await saveQuizAttemptAnswer(
        courseId,
        attempt.quizId,
        attempt.id,
        {
          questionId: question.id,
          selectedOptionIds: question.selectedOptionIds || [],
          markedForReview: nextMarked,
        }
      );
      setAttempt(updated);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update review flag."
      );
    }
  };

  const handleManualSubmit = async () => {
    setConfirmOpen(false);
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const updated = await submitQuizAttempt(courseId, attempt.quizId, attempt.id);
      setAttempt(updated);
      onAttemptUpdated?.(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to submit quiz.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isFinished) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <div>
            <Button variant="outline" size="sm" onClick={onExit} className="mb-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Quizzes
            </Button>
            <h2 className="text-xl font-bold text-[#1F2937]">{attempt.quizTitle}</h2>
            <p className="text-xs text-[#6B7280]">
              Attempt #{attempt.attemptNumber} •{" "}
              {attempt.status === "auto_submitted" ? "Auto-Submitted" : "Submitted"} •
              Time taken: {formatDuration(attempt.timeTakenSeconds)}
            </p>
          </div>
          {attempt.resultsVisible && (
            <Badge
              className={`px-3 py-1 text-sm ${
                attempt.isPassed
                  ? "bg-[#EEF3EE] text-[#4B6B50]"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {attempt.isPassed ? "Passed" : "Not Passed"}
            </Badge>
          )}
        </div>

        {!attempt.resultsVisible ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
            <h3 className="text-base font-semibold text-[#1F2937]">
              Quiz Attempt Submitted
            </h3>
            <p className="mt-1 text-sm text-[#6B7280]">
              Your responses have been recorded. Results will appear once your
              instructor releases them.
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <p className="text-xs text-[#6B7280]">Score</p>
                <p className="mt-1 text-2xl font-bold text-[#1F2937]">
                  {attempt.marksObtained} / {attempt.totalMarks}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <p className="text-xs text-[#6B7280]">Percentage</p>
                <p className="mt-1 text-2xl font-bold text-[#4B6B50]">
                  {attempt.percentage}%
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <p className="text-xs text-[#6B7280]">Correct</p>
                <p className="mt-1 text-2xl font-bold text-[#4B6B50]">
                  {attempt.correctCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <p className="text-xs text-[#6B7280]">Incorrect</p>
                <p className="mt-1 text-2xl font-bold text-red-600">
                  {attempt.incorrectCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <p className="text-xs text-[#6B7280]">Unattempted</p>
                <p className="mt-1 text-2xl font-bold text-[#6B7280]">
                  {attempt.unattemptedCount}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {attempt.questions.map((q, idx) => {
                const selectedSet = new Set(q.selectedOptionIds || []);
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-[#E5E7EB] bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#6B7280]">
                        Question {idx + 1} • {q.marks} Marks
                      </span>
                      <Badge variant="outline" className="uppercase text-[10px]">
                        {q.type.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="mt-2 font-medium text-[#1F2937]">
                      {q.questionText}
                    </p>
                    <div className="mt-3 space-y-2">
                      {q.options.map((opt) => {
                        const isPicked = selectedSet.has(opt.id);
                        const isRight = opt.isCorrect === true;
                        return (
                          <div
                            key={opt.id}
                            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                              isRight
                                ? "border-[#6B8F71] bg-[#EEF3EE]"
                                : isPicked && opt.isCorrect === false
                                  ? "border-red-300 bg-red-50"
                                  : "border-[#E5E7EB] bg-[#F9FAF9]"
                            }`}
                          >
                            <span>{opt.text}</span>
                            <div className="flex items-center gap-2 text-xs">
                              {isPicked && (
                                <Badge variant="outline" className="text-[10px]">
                                  Your Answer
                                </Badge>
                              )}
                              {isRight && (
                                <CheckCircle2 className="h-4 w-4 text-[#4B6B50]" />
                              )}
                              {isPicked && opt.isCorrect === false && (
                                <XCircle className="h-4 w-4 text-red-600" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {q.explanation && (
                      <p className="mt-3 rounded-lg bg-[#F9FAF9] p-3 text-xs text-[#4B5563]">
                        <strong>Explanation:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Quiz Header & Timer */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-[#1F2937]">{attempt.quizTitle}</h2>
          <p className="text-xs text-[#6B7280]">
            Attempt #{attempt.attemptNumber} • Answered {counts.answered}/{counts.total} •
            Marked for Review: {counts.marked}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold ${
              secondsLeft <= 60
                ? "border-red-300 bg-red-50 text-red-700"
                : "border-[#6B8F71]/40 bg-[#EEF3EE] text-[#1F2937]"
            }`}
          >
            <Clock className="h-4 w-4 text-[#4B6B50]" />
            {formatDuration(secondsLeft)}
          </div>
          <Button
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
            className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Submitting..." : "Submit Quiz"}
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-4">
        {/* Question Card */}
        <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm lg:col-span-3">
          {currentQuestion && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
                <div className="flex items-center gap-2">
                  <Badge className="bg-[#EEF3EE] text-[#4B6B50]">
                    Question {currentIndex + 1} of {attempt.questions.length}
                  </Badge>
                  <Badge variant="outline">{currentQuestion.marks} Marks</Badge>
                  <span className="text-xs text-[#6B7280]">
                    {currentQuestion.type === "multiple_select"
                      ? "Select all that apply"
                      : "Select one answer"}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant={currentQuestion.markedForReview ? "default" : "outline"}
                  onClick={() => void handleToggleReview(currentQuestion)}
                  className={
                    currentQuestion.markedForReview
                      ? "bg-amber-500 text-white hover:bg-amber-600"
                      : ""
                  }
                >
                  <Flag className="h-3.5 w-3.5" />
                  {currentQuestion.markedForReview ? "Marked for Review" : "Mark for Review"}
                </Button>
              </div>

              <p className="text-base font-medium leading-relaxed text-[#1F2937]">
                {currentQuestion.questionText}
              </p>

              <div className="space-y-2.5 pt-2">
                {currentQuestion.options.map((opt) => {
                  const isSelected = (currentQuestion.selectedOptionIds || []).includes(
                    opt.id
                  );
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => void handleToggleOption(currentQuestion, opt.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                        isSelected
                          ? "border-[#6B8F71] bg-[#EEF3EE] font-medium text-[#1F2937]"
                          : "border-[#E5E7EB] bg-[#F9FAF9] text-[#374151] hover:border-[#6B8F71]/60"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center border text-xs ${
                          currentQuestion.type === "multiple_select"
                            ? "rounded"
                            : "rounded-full"
                        } ${
                          isSelected
                            ? "border-[#4B6B50] bg-[#6B8F71] text-white"
                            : "border-gray-300 bg-white"
                        }`}
                      >
                        {isSelected ? "✓" : ""}
                      </span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <span className="text-xs text-[#6B7280]">
                  {savingId === currentQuestion.id ? "Saving..." : "Answers auto-saved"}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentIndex >= attempt.questions.length - 1}
                  onClick={() =>
                    setCurrentIndex((i) =>
                      Math.min(attempt.questions.length - 1, i + 1)
                    )
                  }
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </div>

        {/* Question Navigator */}
        <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-[#1F2937]">Question Palette</h3>
          <div className="grid grid-cols-5 gap-2">
            {attempt.questions.map((q, idx) => {
              const isAnswered = (q.selectedOptionIds || []).length > 0;
              const isMarked = Boolean(q.markedForReview);
              const isActive = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-9 rounded-lg border text-xs font-semibold transition ${
                    isActive ? "ring-2 ring-[#4B6B50]" : ""
                  } ${
                    isMarked
                      ? "border-amber-400 bg-amber-100 text-amber-900"
                      : isAnswered
                        ? "border-[#6B8F71] bg-[#EEF3EE] text-[#4B6B50]"
                        : "border-[#E5E7EB] bg-[#F9FAF9] text-[#6B7280]"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="space-y-1 border-t border-[#E5E7EB] pt-3 text-xs text-[#6B7280]">
            <p>Answered: {counts.answered}</p>
            <p>Unanswered: {counts.unanswered}</p>
            <p>Marked for Review: {counts.marked}</p>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Submit Quiz Attempt"
        description={`You have answered ${counts.answered} of ${counts.total} questions (${counts.unanswered} unanswered, ${counts.marked} marked for review). Once submitted, answers cannot be changed.`}
        confirmLabel="Submit Quiz"
        onConfirm={() => void handleManualSubmit()}
      />
    </div>
  );
}
