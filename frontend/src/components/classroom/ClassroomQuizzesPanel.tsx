"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  BellRing,
  Calendar,
  Clock,
  Edit2,
  FileQuestion,
  PlayCircle,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { QuizAttemptPlayer } from "@/components/classroom/QuizAttemptPlayer";
import {
  createQuiz,
  deleteQuiz,
  getCourseQuizzes,
  getQuizAttempt,
  getQuizAttempts,
  sendQuizReminder,
  startQuizAttempt,
  updateQuiz,
} from "@/lib/services/classroom.service";
import type {
  ClassroomContentStatus,
  ClassroomQuizSummary,
  ClassroomQuizzesData,
  QuizAttemptDetail,
  QuizAttemptsListData,
  QuizQuestionType,
} from "@/types";

interface ClassroomQuizzesPanelProps {
  courseId: string;
  role: "student" | "instructor" | "admin";
}

interface DraftOption {
  id?: string;
  text: string;
  isCorrect: boolean;
}

interface DraftQuestion {
  id?: string;
  questionText: string;
  type: QuizQuestionType;
  marks: number;
  negativeMarks: number;
  explanation: string;
  options: DraftOption[];
}

function formatDate(dateString?: string | null): string {
  if (!dateString) return "—";
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function toDateInputValue(dateString?: string | null): string {
  if (!dateString) return "";
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function makeEmptyQuestion(type: QuizQuestionType = "mcq"): DraftQuestion {
  if (type === "true_false") {
    return {
      questionText: "",
      type: "true_false",
      marks: 1,
      negativeMarks: 0,
      explanation: "",
      options: [
        { text: "True", isCorrect: true },
        { text: "False", isCorrect: false },
      ],
    };
  }
  return {
    questionText: "",
    type,
    marks: 1,
    negativeMarks: 0,
    explanation: "",
    options: [
      { text: "", isCorrect: true },
      { text: "", isCorrect: false },
    ],
  };
}

export function ClassroomQuizzesPanel({
  courseId,
  role,
}: ClassroomQuizzesPanelProps) {
  const isManager = role === "instructor" || role === "admin";

  const [data, setData] = useState<ClassroomQuizzesData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Student active/viewed attempt player
  const [activeAttempt, setActiveAttempt] = useState<QuizAttemptDetail | null>(
    null
  );
  const [startingQuizId, setStartingQuizId] = useState<string | null>(null);

  // Manager: Create/Edit Quiz modal
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<ClassroomQuizSummary | null>(
    null
  );
  const [qTitle, setQTitle] = useState("");
  const [qDesc, setQDesc] = useState("");
  const [qInstructions, setQInstructions] = useState("");
  const [qDuration, setQDuration] = useState("30");
  const [qStartDate, setQStartDate] = useState("");
  const [qEndDate, setQEndDate] = useState("");
  const [qPassingMarks, setQPassingMarks] = useState("1");
  const [qMaxAttempts, setQMaxAttempts] = useState("1");
  const [qNegEnabled, setQNegEnabled] = useState(false);
  const [qNegPerWrong, setQNegPerWrong] = useState("0.25");
  const [qRandQuestions, setQRandQuestions] = useState(false);
  const [qRandOptions, setQRandOptions] = useState(false);
  const [qShowResults, setQShowResults] = useState(true);
  const [qShowCorrect, setQShowCorrect] = useState(true);
  const [qStatus, setQStatus] = useState<ClassroomContentStatus>("published");
  const [qQuestions, setQQuestions] = useState<DraftQuestion[]>([
    makeEmptyQuestion("mcq"),
  ]);
  const [savingQuiz, setSavingQuiz] = useState(false);

  // Manager: Delete confirmation
  const [deleteTarget, setDeleteTarget] =
    useState<ClassroomQuizSummary | null>(null);

  // Manager: Attempts modal
  const [attemptsModalOpen, setAttemptsModalOpen] = useState(false);
  const [attemptsData, setAttemptsData] = useState<QuizAttemptsListData | null>(
    null
  );
  const [loadingAttempts, setLoadingAttempts] = useState(false);

  const reloadQuizzes = useCallback(async () => {
    try {
      const result = await getCourseQuizzes(courseId);
      setData(result);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load course quizzes."
      );
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    let active = true;
    getCourseQuizzes(courseId)
      .then((result) => {
        if (!active) return;
        setData(result);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load course quizzes."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  const openNewQuizModal = () => {
    setEditingQuiz(null);
    setQTitle("");
    setQDesc("");
    setQInstructions("");
    setQDuration("30");
    setQStartDate(new Date().toISOString().slice(0, 10));
    setQEndDate(
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    );
    setQPassingMarks("1");
    setQMaxAttempts("1");
    setQNegEnabled(false);
    setQNegPerWrong("0.25");
    setQRandQuestions(false);
    setQRandOptions(false);
    setQShowResults(true);
    setQShowCorrect(true);
    setQStatus("published");
    setQQuestions([makeEmptyQuestion("mcq")]);
    setQuizModalOpen(true);
  };

  const openEditQuizModal = (quiz: ClassroomQuizSummary) => {
    setEditingQuiz(quiz);
    setQTitle(quiz.title);
    setQDesc(quiz.description || "");
    setQInstructions(quiz.instructions || "");
    setQDuration(String(quiz.durationMinutes));
    setQStartDate(toDateInputValue(quiz.startDate));
    setQEndDate(toDateInputValue(quiz.endDate));
    setQPassingMarks(String(quiz.passingMarks));
    setQMaxAttempts(String(quiz.maxAttempts));
    setQNegEnabled(quiz.negativeMarkingEnabled);
    setQNegPerWrong(String(quiz.negativeMarksPerWrong || 0));
    setQRandQuestions(Boolean(quiz.randomizeQuestions));
    setQRandOptions(Boolean(quiz.randomizeOptions));
    setQShowResults(quiz.showResultsImmediately);
    setQShowCorrect(quiz.showCorrectAnswers);
    setQStatus(quiz.status);
    setQQuestions(
      (quiz.questions || []).length > 0
        ? (quiz.questions || []).map((q) => ({
            id: q.id,
            questionText: q.questionText,
            type: q.type,
            marks: q.marks,
            negativeMarks: q.negativeMarks || 0,
            explanation: q.explanation || "",
            options: q.options.map((o) => ({
              id: o.id,
              text: o.text,
              isCorrect: Boolean(o.isCorrect),
            })),
          }))
        : [makeEmptyQuestion("mcq")]
    );
    setQuizModalOpen(true);
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingQuiz(true);
    setFeedback(null);
    try {
      const payload = {
        title: qTitle.trim(),
        description: qDesc.trim(),
        instructions: qInstructions.trim(),
        durationMinutes: Number(qDuration) || 30,
        startDate: new Date(`${qStartDate}T00:00:00`).toISOString(),
        endDate: new Date(`${qEndDate}T23:59:59`).toISOString(),
        passingMarks: Number(qPassingMarks) || 0,
        maxAttempts: Number(qMaxAttempts) || 1,
        negativeMarkingEnabled: qNegEnabled,
        negativeMarksPerWrong: qNegEnabled ? Number(qNegPerWrong) || 0 : 0,
        randomizeQuestions: qRandQuestions,
        randomizeOptions: qRandOptions,
        showResultsImmediately: qShowResults,
        showCorrectAnswers: qShowCorrect,
        status: qStatus,
        questions: qQuestions,
      };

      if (editingQuiz) {
        await updateQuiz(courseId, editingQuiz.id, payload);
        setFeedback({ type: "success", message: "Quiz updated." });
      } else {
        await createQuiz(courseId, payload);
        setFeedback({ type: "success", message: "Quiz created." });
      }
      setQuizModalOpen(false);
      await reloadQuizzes();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save quiz.",
      });
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleDeleteQuiz = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteQuiz(courseId, target.id);
      setFeedback({ type: "success", message: `"${target.title}" deleted.` });
      await reloadQuizzes();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete quiz.",
      });
    }
  };

  const handleSendReminder = async (quiz: ClassroomQuizSummary) => {
    try {
      const res = await sendQuizReminder(courseId, quiz.id);
      setFeedback({ type: "success", message: res.message });
      await reloadQuizzes();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to send reminder.",
      });
    }
  };

  const handleOpenAttempts = async (quizId: string) => {
    setAttemptsModalOpen(true);
    setLoadingAttempts(true);
    try {
      const res = await getQuizAttempts(courseId, quizId);
      setAttemptsData(res);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to load attempts.",
      });
    } finally {
      setLoadingAttempts(false);
    }
  };

  const handleStartOrResume = async (quiz: ClassroomQuizSummary) => {
    setStartingQuizId(quiz.id);
    setFeedback(null);
    try {
      const detail = quiz.activeAttemptId
        ? await getQuizAttempt(courseId, quiz.id, quiz.activeAttemptId)
        : await startQuizAttempt(courseId, quiz.id);
      setActiveAttempt(detail);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to open quiz attempt.",
      });
    } finally {
      setStartingQuizId(null);
    }
  };

  const handleViewPastAttempt = async (quizId: string, attemptId: string) => {
    setStartingQuizId(quizId);
    try {
      const detail = await getQuizAttempt(courseId, quizId, attemptId);
      setActiveAttempt(detail);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to load quiz result.",
      });
    } finally {
      setStartingQuizId(null);
    }
  };

  // Question Builder Helpers
  const updateDraftQuestion = (idx: number, patch: Partial<DraftQuestion>) => {
    setQQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  };

  const setCorrectOption = (
    qIdx: number,
    optIdx: number,
    checked: boolean
  ) => {
    setQQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        return {
          ...q,
          options: q.options.map((opt, oi) => {
            if (q.type === "multiple_select") {
              return oi === optIdx ? { ...opt, isCorrect: checked } : opt;
            }
            return { ...opt, isCorrect: oi === optIdx };
          }),
        };
      })
    );
  };

  if (activeAttempt) {
    return (
      <QuizAttemptPlayer
        courseId={courseId}
        initialAttempt={activeAttempt}
        onExit={() => {
          setActiveAttempt(null);
          void reloadQuizzes();
        }}
        onAttemptUpdated={() => void reloadQuizzes()}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#6B7280]">
        Loading course quizzes...
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
        <AlertCircle className="mx-auto mb-2 h-8 w-8 text-amber-600" />
        <p className="text-sm text-[#4B5563]">
          {errorMsg || "Unable to load quizzes."}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="mt-4"
          onClick={() => {
            setIsLoading(true);
            void reloadQuizzes();
          }}
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  const { quizzes } = data;

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#1F2937]">
            Quizzes & Online Assessments
          </h2>
          <p className="text-xs text-[#6B7280]">
            {isManager
              ? "Build timed objective quizzes, configure negative marking, and monitor student performance."
              : "Take timed course quizzes, review marked questions, and track your assessment scores."}
          </p>
        </div>
        {isManager && (
          <Button
            onClick={openNewQuizModal}
            className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
          >
            <Plus className="h-4 w-4" />
            Create Quiz
          </Button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-[#6B8F71]/40 bg-[#EEF3EE] text-[#1F2937]"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {quizzes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
          <FileQuestion className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
          <h3 className="text-base font-semibold text-[#1F2937]">
            No Quizzes Available
          </h3>
          <p className="mt-1 text-sm text-[#6B7280]">
            {isManager
              ? "Create your first objective assessment for this course."
              : "Published quizzes from your instructor will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {isManager && (
                      <Badge
                        className={`capitalize ${
                          quiz.status === "published"
                            ? "bg-[#EEF3EE] text-[#4B6B50]"
                            : quiz.status === "archived"
                              ? "bg-gray-200 text-gray-700"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {quiz.status}
                      </Badge>
                    )}
                    <Badge variant="outline">{quiz.questionCount} Questions</Badge>
                    <Badge variant="outline">{quiz.totalMarks} Marks</Badge>
                    <Badge variant="outline">{quiz.durationMinutes} min</Badge>
                    {quiz.negativeMarkingEnabled && (
                      <Badge className="bg-amber-50 text-amber-800 hover:bg-amber-50">
                        -{quiz.negativeMarksPerWrong} Negative Marking
                      </Badge>
                    )}
                    {quiz.availabilityState === "upcoming" && (
                      <Badge variant="secondary">Upcoming</Badge>
                    )}
                    {quiz.availabilityState === "ended" && (
                      <Badge className="bg-gray-200 text-gray-700">Closed</Badge>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold text-[#1F2937]">
                    {quiz.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7280]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#6B8F71]" />
                      Window: {formatDate(quiz.startDate)} – {formatDate(quiz.endDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#6B8F71]" />
                      Passing: {quiz.passingMarks} Marks • Max Attempts: {quiz.maxAttempts}
                    </span>
                  </div>

                  {quiz.description && (
                    <p className="text-sm text-[#4B5563]">{quiz.description}</p>
                  )}
                  {quiz.instructions && (
                    <p className="rounded-lg border border-[#E5E7EB] bg-[#F9FAF9] p-3 text-xs text-[#374151]">
                      <strong>Instructions:</strong> {quiz.instructions}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {isManager ? (
                    <>
                      <Button
                        size="sm"
                        onClick={() => void handleOpenAttempts(quiz.id)}
                        className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                      >
                        <BarChart3 className="h-4 w-4" />
                        Results ({quiz.attemptStats?.completedAttempts || 0})
                      </Button>
                      {quiz.status === "published" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={Boolean(quiz.deadlineReminderSentAt)}
                          onClick={() => void handleSendReminder(quiz)}
                        >
                          <BellRing className="h-4 w-4" />
                          {quiz.deadlineReminderSentAt ? "Reminded" : "Remind"}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditQuizModal(quiz)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => setDeleteTarget(quiz)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      disabled={
                        startingQuizId === quiz.id ||
                        (!quiz.activeAttemptId && !quiz.canStartNewAttempt)
                      }
                      onClick={() => void handleStartOrResume(quiz)}
                      className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                    >
                      <PlayCircle className="h-4 w-4" />
                      {quiz.activeAttemptId
                        ? "Resume Attempt"
                        : quiz.canStartNewAttempt
                          ? "Start Quiz"
                          : quiz.availabilityState === "upcoming"
                            ? "Not Open Yet"
                            : "Attempts Exhausted"}
                    </Button>
                  )}
                </div>
              </div>

              {/* Manager Stats Bar */}
              {isManager && quiz.attemptStats && (
                <div className="mt-4 flex flex-wrap gap-4 border-t border-[#E5E7EB] pt-3 text-xs text-[#4B5563]">
                  <span>
                    Completed:{" "}
                    <strong>{quiz.attemptStats.completedAttempts}</strong>
                  </span>
                  <span>
                    Passed: <strong className="text-[#4B6B50]">{quiz.attemptStats.passedCount}</strong>
                  </span>
                  <span>
                    Avg Score: <strong>{quiz.attemptStats.averageMarks} / {quiz.totalMarks}</strong>
                  </span>
                </div>
              )}

              {/* Student Past Attempts */}
              {!isManager && quiz.myAttempts && quiz.myAttempts.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-3">
                  <p className="text-xs font-semibold text-[#1F2937]">
                    Previous Attempts ({quiz.attemptsUsed}/{quiz.maxAttempts})
                  </p>
                  <div className="space-y-2">
                    {quiz.myAttempts.map((att) => (
                      <div
                        key={att.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] px-3 py-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">
                            Attempt #{att.attemptNumber}
                          </span>
                          <span className="text-[#6B7280]">
                            {formatDate(att.submittedAt)}
                          </span>
                          {att.resultsVisible ? (
                            <Badge
                              className={
                                att.isPassed
                                  ? "bg-[#EEF3EE] text-[#4B6B50]"
                                  : "bg-red-50 text-red-700"
                              }
                            >
                              {att.marksObtained}/{att.totalMarks} ({att.percentage}%) •{" "}
                              {att.isPassed ? "Passed" : "Failed"}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Results Pending</Badge>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleViewPastAttempt(quiz.id, att.id)}
                        >
                          View Details
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Manager: Create/Edit Quiz Modal */}
      <Dialog open={quizModalOpen} onOpenChange={setQuizModalOpen}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingQuiz ? "Edit Quiz" : "Create Quiz"}
            </DialogTitle>
            <DialogDescription>
              Configure timing, attempts, negative marking, and objective questions.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveQuiz} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="qz-title">Quiz Title *</Label>
                <Input
                  id="qz-title"
                  required
                  value={qTitle}
                  onChange={(e) => setQTitle(e.target.value)}
                  placeholder="e.g., Module 2 Checkpoint Quiz"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="qz-desc">Description</Label>
                <Textarea
                  id="qz-desc"
                  rows={2}
                  value={qDesc}
                  onChange={(e) => setQDesc(e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="qz-inst">Instructions</Label>
                <Textarea
                  id="qz-inst"
                  rows={2}
                  value={qInstructions}
                  onChange={(e) => setQInstructions(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qz-start">Start Date *</Label>
                <Input
                  id="qz-start"
                  type="date"
                  required
                  value={qStartDate}
                  onChange={(e) => setQStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qz-end">End Date *</Label>
                <Input
                  id="qz-end"
                  type="date"
                  required
                  value={qEndDate}
                  onChange={(e) => setQEndDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qz-dur">Duration (Minutes) *</Label>
                <Input
                  id="qz-dur"
                  type="number"
                  min={1}
                  required
                  value={qDuration}
                  onChange={(e) => setQDuration(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qz-pass">Passing Marks *</Label>
                <Input
                  id="qz-pass"
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={qPassingMarks}
                  onChange={(e) => setQPassingMarks(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qz-att">Max Attempts *</Label>
                <Input
                  id="qz-att"
                  type="number"
                  min={1}
                  required
                  value={qMaxAttempts}
                  onChange={(e) => setQMaxAttempts(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qz-status">Status</Label>
                <select
                  id="qz-status"
                  value={qStatus}
                  onChange={(e) =>
                    setQStatus(e.target.value as ClassroomContentStatus)
                  }
                  className="h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="grid gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3 text-xs sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={qNegEnabled}
                  onCheckedChange={(c) => setQNegEnabled(Boolean(c))}
                />
                Enable Negative Marking
              </label>
              {qNegEnabled && (
                <div className="flex items-center gap-2">
                  <span>Penalty per wrong:</span>
                  <Input
                    type="number"
                    min={0}
                    step="0.25"
                    value={qNegPerWrong}
                    onChange={(e) => setQNegPerWrong(e.target.value)}
                    className="h-8 w-24 bg-white"
                  />
                </div>
              )}
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={qRandQuestions}
                  onCheckedChange={(c) => setQRandQuestions(Boolean(c))}
                />
                Randomize Question Order
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={qRandOptions}
                  onCheckedChange={(c) => setQRandOptions(Boolean(c))}
                />
                Randomize Answer Options
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={qShowResults}
                  onCheckedChange={(c) => setQShowResults(Boolean(c))}
                />
                Show Results Immediately
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={qShowCorrect}
                  onCheckedChange={(c) => setQShowCorrect(Boolean(c))}
                />
                Show Correct Answers After Submit
              </label>
            </div>

            {/* Question Builder */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1F2937]">
                  Questions ({qQuestions.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setQQuestions((prev) => [...prev, makeEmptyQuestion("mcq")])
                    }
                  >
                    + MCQ
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setQQuestions((prev) => [
                        ...prev,
                        makeEmptyQuestion("true_false"),
                      ])
                    }
                  >
                    + True/False
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setQQuestions((prev) => [
                        ...prev,
                        makeEmptyQuestion("multiple_select"),
                      ])
                    }
                  >
                    + Multi-Select
                  </Button>
                </div>
              </div>

              {qQuestions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#4B6B50]">
                      Q{qIdx + 1} ({q.type.replace("_", " ").toUpperCase()})
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#6B7280]">Marks:</span>
                      <Input
                        type="number"
                        min={0.5}
                        step="0.5"
                        value={q.marks}
                        onChange={(e) =>
                          updateDraftQuestion(qIdx, {
                            marks: Number(e.target.value) || 1,
                          })
                        }
                        className="h-8 w-20"
                      />
                      {qQuestions.length > 1 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-8 text-red-600"
                          onClick={() =>
                            setQQuestions((prev) =>
                              prev.filter((_, i) => i !== qIdx)
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <Input
                    required
                    value={q.questionText}
                    onChange={(e) =>
                      updateDraftQuestion(qIdx, { questionText: e.target.value })
                    }
                    placeholder="Enter question text..."
                  />

                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type={q.type === "multiple_select" ? "checkbox" : "radio"}
                          name={`q-correct-${qIdx}`}
                          checked={opt.isCorrect}
                          onChange={(e) =>
                            setCorrectOption(qIdx, optIdx, e.target.checked)
                          }
                          aria-label={`Mark option ${optIdx + 1} as correct`}
                        />
                        <Input
                          required
                          value={opt.text}
                          onChange={(e) =>
                            updateDraftQuestion(qIdx, {
                              options: q.options.map((o, oi) =>
                                oi === optIdx ? { ...o, text: e.target.value } : o
                              ),
                            })
                          }
                          placeholder={`Option ${optIdx + 1}`}
                          className="flex-1"
                        />
                        {q.options.length > 2 && q.type !== "true_false" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              updateDraftQuestion(qIdx, {
                                options: q.options.filter((_, oi) => oi !== optIdx),
                              })
                            }
                          >
                            ×
                          </Button>
                        )}
                      </div>
                    ))}
                    {q.type !== "true_false" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          updateDraftQuestion(qIdx, {
                            options: [...q.options, { text: "", isCorrect: false }],
                          })
                        }
                      >
                        + Add Option
                      </Button>
                    )}
                  </div>

                  <Input
                    value={q.explanation}
                    onChange={(e) =>
                      updateDraftQuestion(qIdx, { explanation: e.target.value })
                    }
                    placeholder="Optional explanation shown after submission..."
                  />
                </div>
              ))}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuizModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingQuiz}
                className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
              >
                {savingQuiz
                  ? "Saving..."
                  : editingQuiz
                    ? "Save Quiz"
                    : "Create Quiz"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manager: Attempts & Results Modal */}
      <Dialog open={attemptsModalOpen} onOpenChange={setAttemptsModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Quiz Performance: {attemptsData?.quiz.title || ""}
            </DialogTitle>
            <DialogDescription>
              {attemptsData
                ? `Completed: ${attemptsData.stats.completedAttempts} • Pass Rate: ${attemptsData.stats.passRate}% • Average: ${attemptsData.stats.averageMarks} / ${attemptsData.quiz.totalMarks}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {loadingAttempts ? (
            <p className="py-8 text-center text-sm text-[#6B7280]">
              Loading quiz attempts...
            </p>
          ) : !attemptsData || attemptsData.attempts.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6B7280]">
              No student attempts recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {attemptsData.attempts.map((att) => (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1F2937]">
                      {att.student?.name || "Student"}{" "}
                      <span className="font-normal text-[#6B7280]">
                        ({att.student?.email || ""})
                      </span>
                    </p>
                    <p className="text-[#6B7280]">
                      Attempt #{att.attemptNumber} •{" "}
                      {att.status.replace("_", " ")} •{" "}
                      {formatDate(att.submittedAt || att.startedAt)}
                    </p>
                  </div>
                  {att.status !== "in_progress" ? (
                    <Badge
                      className={
                        att.isPassed
                          ? "bg-[#EEF3EE] text-[#4B6B50]"
                          : "bg-red-50 text-red-700"
                      }
                    >
                      {att.marksObtained}/{att.totalMarks} ({att.percentage}%) •{" "}
                      {att.isPassed ? "Passed" : "Failed"}
                    </Badge>
                  ) : (
                    <Badge variant="outline">In Progress</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Quiz"
        description={`Are you sure you want to delete "${deleteTarget?.title || ""}" and all student attempts? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => void handleDeleteQuiz()}
      />
    </div>
  );
}
