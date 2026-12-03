"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BellRing,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit2,
  ExternalLink,
  FileText,
  History,
  Link2,
  Paperclip,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Upload,
  Users,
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
import {
  createAssignment,
  deleteAssignment,
  evaluateSubmission,
  getAssignmentSubmissions,
  getCourseAssignments,
  sendAssignmentReminder,
  submitAssignment,
  updateAssignment,
  uploadClassroomResource,
} from "@/lib/services/classroom.service";
import type {
  AssignmentSubmission,
  AssignmentSubmissionsData,
  AssignmentSubmissionStatus,
  ClassroomAssignment,
  ClassroomAssignmentsData,
  ClassroomContentStatus,
  ClassroomPostAttachment,
  SubmissionFile,
} from "@/types";

interface ClassroomAssignmentsPanelProps {
  courseId: string;
  role: "student" | "instructor" | "admin";
}

type SubmissionFilter =
  | "all"
  | "pending"
  | "submitted"
  | "late"
  | "evaluated"
  | "not_submitted";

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

function submissionBadge(status?: AssignmentSubmissionStatus) {
  switch (status) {
    case "evaluated":
      return (
        <Badge className="bg-[#EEF3EE] text-[#4B6B50] hover:bg-[#EEF3EE]">
          Evaluated
        </Badge>
      );
    case "late":
      return (
        <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
          Late
        </Badge>
      );
    case "submitted":
      return (
        <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
          Submitted
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="text-[#6B7280]">
          Not Submitted
        </Badge>
      );
  }
}

export function ClassroomAssignmentsPanel({
  courseId,
  role,
}: ClassroomAssignmentsPanelProps) {
  const isManager = role === "instructor" || role === "admin";

  const [data, setData] = useState<ClassroomAssignmentsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Manager: Create/Edit Assignment Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [editingAssign, setEditingAssign] = useState<ClassroomAssignment | null>(null);
  const [aTitle, setATitle] = useState("");
  const [aDesc, setADesc] = useState("");
  const [aInstructions, setAInstructions] = useState("");
  const [aStartDate, setAStartDate] = useState("");
  const [aDueDate, setADueDate] = useState("");
  const [aMaxMarks, setAMaxMarks] = useState("100");
  const [aAllowResubmit, setAAllowResubmit] = useState(false);
  const [aAllowLate, setAAllowLate] = useState(true);
  const [aStatus, setAStatus] = useState<ClassroomContentStatus>("published");
  const [aAttachments, setAAttachments] = useState<ClassroomPostAttachment[]>([]);
  const [uploadingRefFile, setUploadingRefFile] = useState(false);
  const [savingAssign, setSavingAssign] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<ClassroomAssignment | null>(null);

  // Student: Submit / Resubmit Modal
  const [submitTarget, setSubmitTarget] = useState<ClassroomAssignment | null>(null);
  const [sText, setSText] = useState("");
  const [sLink, setSLink] = useState("");
  const [sFiles, setSFiles] = useState<SubmissionFile[]>([]);
  const [uploadingSubFile, setUploadingSubFile] = useState(false);
  const [submittingWork, setSubmittingWork] = useState(false);

  // Student: History toggle
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>(
    {}
  );

  // Manager: Submissions & Evaluation Modal
  const [submissionsModalOpen, setSubmissionsModalOpen] = useState(false);
  const [submissionsData, setSubmissionsData] =
    useState<AssignmentSubmissionsData | null>(null);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [subFilter, setSubFilter] = useState<SubmissionFilter>("all");
  const [gradeDrafts, setGradeDrafts] = useState<
    Record<string, { marks: string; feedback: string }>
  >({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  const reloadAssignments = useCallback(async () => {
    try {
      const result = await getCourseAssignments(courseId);
      setData(result);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load assignments."
      );
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    let active = true;
    getCourseAssignments(courseId)
      .then((result) => {
        if (!active) return;
        setData(result);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load assignments."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  const openNewAssignModal = () => {
    setEditingAssign(null);
    setATitle("");
    setADesc("");
    setAInstructions("");
    const today = new Date().toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    setAStartDate(today);
    setADueDate(nextWeek);
    setAMaxMarks("100");
    setAAllowResubmit(false);
    setAAllowLate(true);
    setAStatus("published");
    setAAttachments([]);
    setAssignModalOpen(true);
  };

  const openEditAssignModal = (item: ClassroomAssignment) => {
    setEditingAssign(item);
    setATitle(item.title);
    setADesc(item.description);
    setAInstructions(item.instructions || "");
    setAStartDate(toDateInputValue(item.startDate));
    setADueDate(toDateInputValue(item.dueDate));
    setAMaxMarks(String(item.maxMarks));
    setAAllowResubmit(item.allowResubmission);
    setAAllowLate(item.allowLateSubmission);
    setAStatus(item.status);
    setAAttachments(item.attachments || []);
    setAssignModalOpen(true);
  };

  const handleUploadRefAttachment = async (file?: File | null) => {
    if (!file) return;
    setUploadingRefFile(true);
    try {
      const uploaded = await uploadClassroomResource(file);
      setAAttachments((prev) => [
        ...prev,
        {
          title: file.name,
          url: uploaded.secureUrl || uploaded.url,
          publicId: uploaded.publicId,
          fileType: uploaded.format || "file",
        },
      ]);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Attachment upload failed.",
      });
    } finally {
      setUploadingRefFile(false);
    }
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAssign(true);
    setFeedback(null);
    try {
      const payload = {
        title: aTitle.trim(),
        description: aDesc.trim(),
        instructions: aInstructions.trim(),
        attachments: aAttachments,
        startDate: new Date(`${aStartDate}T00:00:00`).toISOString(),
        dueDate: new Date(`${aDueDate}T23:59:59`).toISOString(),
        maxMarks: Number(aMaxMarks) || 100,
        allowResubmission: aAllowResubmit,
        allowLateSubmission: aAllowLate,
        status: aStatus,
      };

      if (editingAssign) {
        await updateAssignment(courseId, editingAssign.id, payload);
        setFeedback({ type: "success", message: "Assignment updated." });
      } else {
        await createAssignment(courseId, payload);
        setFeedback({ type: "success", message: "Assignment created." });
      }
      setAssignModalOpen(false);
      await reloadAssignments();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save assignment.",
      });
    } finally {
      setSavingAssign(false);
    }
  };

  const handleDeleteAssignment = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteAssignment(courseId, target.id);
      setFeedback({ type: "success", message: `"${target.title}" deleted.` });
      await reloadAssignments();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete assignment.",
      });
    }
  };

  const handleSendReminder = async (item: ClassroomAssignment) => {
    try {
      const res = await sendAssignmentReminder(courseId, item.id);
      setFeedback({ type: "success", message: res.message });
      await reloadAssignments();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to send reminder.",
      });
    }
  };

  // Student Submission Modal
  const openSubmitModal = (item: ClassroomAssignment) => {
    setSubmitTarget(item);
    setSText(item.mySubmission?.textResponse || "");
    setSLink(item.mySubmission?.externalLink || "");
    setSFiles(item.mySubmission?.files || []);
  };

  const handleUploadSubmissionFile = async (file?: File | null) => {
    if (!file) return;
    setUploadingSubFile(true);
    try {
      const uploaded = await uploadClassroomResource(file);
      setSFiles((prev) => [
        ...prev,
        {
          title: file.name,
          url: uploaded.secureUrl || uploaded.url,
          publicId: uploaded.publicId,
          fileType: uploaded.format || "file",
          fileSize: uploaded.bytes || file.size || 0,
        },
      ]);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "File upload failed.",
      });
    } finally {
      setUploadingSubFile(false);
    }
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget) return;
    setSubmittingWork(true);
    setFeedback(null);
    try {
      await submitAssignment(courseId, submitTarget.id, {
        textResponse: sText.trim(),
        externalLink: sLink.trim(),
        files: sFiles,
      });
      setSubmitTarget(null);
      setFeedback({ type: "success", message: "Assignment submitted successfully." });
      await reloadAssignments();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Submission failed.",
      });
    } finally {
      setSubmittingWork(false);
    }
  };

  // Manager: Load Submissions
  const openSubmissionsModal = async (
    assignmentId: string,
    filter: SubmissionFilter = "all"
  ) => {
    setSubmissionsModalOpen(true);
    setLoadingSubmissions(true);
    setSubFilter(filter);
    try {
      const res = await getAssignmentSubmissions(courseId, assignmentId, filter);
      setSubmissionsData(res);
      const drafts: Record<string, { marks: string; feedback: string }> = {};
      for (const s of res.submissions) {
        drafts[s.id] = {
          marks: s.marksAwarded !== null ? String(s.marksAwarded) : "",
          feedback: s.feedback || "",
        };
      }
      setGradeDrafts(drafts);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to load submissions.",
      });
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleEvaluate = async (submission: AssignmentSubmission) => {
    if (!submissionsData) return;
    const draft = gradeDrafts[submission.id];
    if (!draft || draft.marks === "") return;

    setEvaluatingId(submission.id);
    setFeedback(null);
    try {
      await evaluateSubmission(
        courseId,
        submissionsData.assignment.id,
        submission.id,
        {
          marksAwarded: Number(draft.marks),
          feedback: draft.feedback.trim(),
        }
      );
      setFeedback({
        type: "success",
        message: `Evaluated submission for ${submission.student?.name || "student"}.`,
      });
      await openSubmissionsModal(submissionsData.assignment.id, subFilter);
      await reloadAssignments();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Evaluation failed.",
      });
    } finally {
      setEvaluatingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#6B7280]">
        Loading course assignments...
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
        <AlertCircle className="mx-auto mb-2 h-8 w-8 text-amber-600" />
        <p className="text-sm text-[#4B5563]">
          {errorMsg || "Unable to load assignments."}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="mt-4"
          onClick={() => {
            setIsLoading(true);
            void reloadAssignments();
          }}
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  const { assignments } = data;

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#1F2937]">
            Course Assignments
          </h2>
          <p className="text-xs text-[#6B7280]">
            {isManager
              ? "Create assignments, monitor pending evaluations, and grade student submissions."
              : "View deadlines, submit files, links, or text answers, and check marks & feedback."}
          </p>
        </div>
        {isManager && (
          <Button
            onClick={openNewAssignModal}
            className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
          >
            <Plus className="h-4 w-4" />
            Create Assignment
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

      {assignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
          <ClipboardList className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
          <h3 className="text-base font-semibold text-[#1F2937]">
            No Assignments Yet
          </h3>
          <p className="mt-1 text-sm text-[#6B7280]">
            {isManager
              ? "Create your first assignment to collect and evaluate student work."
              : "Assignments published by your instructor will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {assignments.map((item) => {
            const sub = item.mySubmission;
            const showHistory = Boolean(expandedHistoryIds[item.id]);

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {isManager ? (
                        <Badge
                          className={`capitalize ${
                            item.status === "published"
                              ? "bg-[#EEF3EE] text-[#4B6B50]"
                              : item.status === "archived"
                                ? "bg-gray-200 text-gray-700"
                                : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.status}
                        </Badge>
                      ) : (
                        submissionBadge(item.submissionStatus)
                      )}

                      <Badge variant="outline">Max {item.maxMarks} Marks</Badge>

                      {item.availabilityState === "upcoming" && (
                        <Badge variant="secondary">Upcoming</Badge>
                      )}
                      {item.availabilityState === "past_due" && (
                        <Badge className="bg-red-50 text-red-700 hover:bg-red-50">
                          Past Due
                        </Badge>
                      )}
                      {item.allowResubmission && (
                        <Badge variant="outline" className="text-[#4B6B50]">
                          Resubmission Allowed
                        </Badge>
                      )}
                    </div>

                    <h3 className="text-lg font-semibold text-[#1F2937]">
                      {item.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7280]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#6B8F71]" />
                        Starts: {formatDate(item.startDate)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#6B8F71]" />
                        Due: {formatDate(item.dueDate)}
                      </span>
                    </div>

                    <p className="whitespace-pre-line text-sm text-[#4B5563]">
                      {item.description}
                    </p>

                    {item.instructions && (
                      <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3 text-xs text-[#374151]">
                        <strong className="block font-semibold text-[#1F2937]">
                          Instructions:
                        </strong>
                        <span className="whitespace-pre-line">{item.instructions}</span>
                      </div>
                    )}

                    {item.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {item.attachments.map((att, idx) => (
                          <a
                            key={`${att.url}-${idx}`}
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F9FAF9] px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]"
                          >
                            <Paperclip className="h-3.5 w-3.5 text-[#6B8F71]" />
                            {att.title || "Reference Attachment"}
                            <ExternalLink className="h-3 w-3 text-[#6B7280]" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Action Panel */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {isManager ? (
                      <>
                        <Button
                          size="sm"
                          onClick={() => void openSubmissionsModal(item.id, "all")}
                          className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                        >
                          <Users className="h-4 w-4" />
                          Submissions ({item.submissionStats?.totalSubmissions || 0})
                        </Button>
                        {item.status === "published" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={Boolean(item.deadlineReminderSentAt)}
                            onClick={() => void handleSendReminder(item)}
                            title={
                              item.deadlineReminderSentAt
                                ? "Reminder already sent"
                                : "Send deadline reminder to unsubmitted students"
                            }
                          >
                            <BellRing className="h-4 w-4" />
                            {item.deadlineReminderSentAt ? "Reminded" : "Remind"}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditAssignModal(item)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        disabled={!item.canSubmit}
                        onClick={() => openSubmitModal(item)}
                        className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                      >
                        <Send className="h-4 w-4" />
                        {sub ? "Resubmit Work" : "Submit Assignment"}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Manager Submission Summary Bar */}
                {isManager && item.submissionStats && (
                  <div className="mt-4 flex flex-wrap gap-3 border-t border-[#E5E7EB] pt-3 text-xs text-[#4B5563]">
                    <span>
                      Pending Evaluation:{" "}
                      <strong className="text-[#1F2937]">
                        {item.submissionStats.pendingEvaluation}
                      </strong>
                    </span>
                    <span>
                      Evaluated:{" "}
                      <strong className="text-[#4B6B50]">
                        {item.submissionStats.evaluated}
                      </strong>
                    </span>
                    <span>
                      Late:{" "}
                      <strong className="text-amber-700">
                        {item.submissionStats.late}
                      </strong>
                    </span>
                    <span>
                      Not Submitted:{" "}
                      <strong className="text-[#1F2937]">
                        {item.submissionStats.notSubmitted}
                      </strong>
                    </span>
                  </div>
                )}

                {/* Student Submission & Evaluation Panel */}
                {!isManager && sub && (
                  <div className="mt-4 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                        <span className="font-semibold text-[#1F2937]">
                          Your Submission (Attempt #{sub.attemptNumber})
                        </span>
                        <span>• Submitted {formatDate(sub.submittedAt)}</span>
                        {sub.isLate && (
                          <Badge className="bg-amber-100 text-amber-800">
                            Submitted Late
                          </Badge>
                        )}
                      </div>
                      {sub.status === "evaluated" && (
                        <Badge className="bg-[#6B8F71] text-white">
                          Score: {sub.marksAwarded} / {item.maxMarks}
                        </Badge>
                      )}
                    </div>

                    {sub.textResponse && (
                      <p className="whitespace-pre-line text-xs text-[#374151]">
                        {sub.textResponse}
                      </p>
                    )}
                    {sub.externalLink && (
                      <a
                        href={sub.externalLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B6B50] underline"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        {sub.externalLink}
                      </a>
                    )}
                    {sub.files.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {sub.files.map((f, idx) => (
                          <a
                            key={`${f.url}-${idx}`}
                            href={f.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs text-[#1F2937]"
                          >
                            <FileText className="h-3.5 w-3.5 text-[#6B8F71]" />
                            {f.title}
                          </a>
                        ))}
                      </div>
                    )}

                    {sub.status === "evaluated" && sub.feedback && (
                      <div className="rounded-lg border border-[#6B8F71]/30 bg-[#EEF3EE] p-3 text-xs text-[#1F2937]">
                        <strong className="block font-semibold text-[#4B6B50]">
                          Instructor Feedback:
                        </strong>
                        <p className="mt-1 whitespace-pre-line">{sub.feedback}</p>
                      </div>
                    )}

                    {sub.history.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHistoryIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#4B6B50] underline"
                        >
                          <History className="h-3.5 w-3.5" />
                          {showHistory
                            ? "Hide Previous Attempts"
                            : `View Previous Attempts (${sub.history.length})`}
                        </button>
                        {showHistory && (
                          <div className="mt-2 space-y-2 border-l-2 border-[#E5E7EB] pl-3">
                            {sub.history.map((h) => (
                              <div key={h.attemptNumber} className="text-xs text-[#6B7280]">
                                <strong>Attempt #{h.attemptNumber}</strong> •{" "}
                                {formatDate(h.submittedAt)}{" "}
                                {h.isLate ? "(Late)" : ""}
                                {h.textResponse ? ` — ${h.textResponse}` : ""}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Manager: Create/Edit Assignment Modal */}
      <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAssign ? "Edit Assignment" : "Create Assignment"}
            </DialogTitle>
            <DialogDescription>
              Set deadlines, maximum marks, instructions, and resubmission rules.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveAssignment} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="asgn-title">Title *</Label>
              <Input
                id="asgn-title"
                required
                value={aTitle}
                onChange={(e) => setATitle(e.target.value)}
                placeholder="e.g., Module 3 Practical Project"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="asgn-desc">Description *</Label>
              <Textarea
                id="asgn-desc"
                required
                rows={3}
                value={aDesc}
                onChange={(e) => setADesc(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="asgn-inst">Instructions</Label>
              <Textarea
                id="asgn-inst"
                rows={3}
                value={aInstructions}
                onChange={(e) => setAInstructions(e.target.value)}
                placeholder="Deliverables, formatting rules, and grading rubric..."
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="asgn-start">Start Date *</Label>
                <Input
                  id="asgn-start"
                  type="date"
                  required
                  value={aStartDate}
                  onChange={(e) => setAStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="asgn-due">Due Date *</Label>
                <Input
                  id="asgn-due"
                  type="date"
                  required
                  value={aDueDate}
                  onChange={(e) => setADueDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="asgn-marks">Max Marks *</Label>
                <Input
                  id="asgn-marks"
                  type="number"
                  min={1}
                  required
                  value={aMaxMarks}
                  onChange={(e) => setAMaxMarks(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="asgn-status">Status</Label>
                <select
                  id="asgn-status"
                  value={aStatus}
                  onChange={(e) =>
                    setAStatus(e.target.value as ClassroomContentStatus)
                  }
                  className="h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div className="flex flex-col justify-end gap-2 pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <Checkbox
                    checked={aAllowResubmit}
                    onCheckedChange={(c) => setAAllowResubmit(Boolean(c))}
                  />
                  Allow student resubmissions
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <Checkbox
                    checked={aAllowLate}
                    onCheckedChange={(c) => setAAllowLate(Boolean(c))}
                  />
                  Accept late submissions (flagged as Late)
                </label>
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3">
              <Label className="text-xs font-semibold">
                Reference Attachments (Optional)
              </Label>
              {aAttachments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {aAttachments.map((att, idx) => (
                    <Badge key={`${att.url}-${idx}`} variant="outline" className="gap-1">
                      {att.title}
                      <button
                        type="button"
                        onClick={() =>
                          setAAttachments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="ml-1 text-red-600"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]">
                <Upload className="h-3.5 w-3.5 text-[#6B8F71]" />
                {uploadingRefFile ? "Uploading..." : "Upload Reference File"}
                <input
                  type="file"
                  className="hidden"
                  disabled={uploadingRefFile}
                  onChange={(e) => void handleUploadRefAttachment(e.target.files?.[0])}
                />
              </label>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssignModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingAssign || uploadingRefFile}
                className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
              >
                {savingAssign
                  ? "Saving..."
                  : editingAssign
                    ? "Save Assignment"
                    : "Create Assignment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Student: Submit Assignment Modal */}
      <Dialog
        open={Boolean(submitTarget)}
        onOpenChange={(open) => !open && setSubmitTarget(null)}
      >
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Submit: {submitTarget?.title}</DialogTitle>
            <DialogDescription>
              Provide a text answer, external link, uploaded file(s), or a combination.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitAssignment} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sub-text">Written / Text Response</Label>
              <Textarea
                id="sub-text"
                rows={4}
                value={sText}
                onChange={(e) => setSText(e.target.value)}
                placeholder="Write your solution summary or notes..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sub-link">External Link (GitHub / Drive / Live Demo)</Label>
              <Input
                id="sub-link"
                type="url"
                value={sLink}
                onChange={(e) => setSLink(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3">
              <Label className="text-xs font-semibold">Upload Files</Label>
              {sFiles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {sFiles.map((f, idx) => (
                    <Badge key={`${f.url}-${idx}`} variant="outline" className="gap-1">
                      {f.title}
                      <button
                        type="button"
                        onClick={() =>
                          setSFiles((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="ml-1 text-red-600"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]">
                <Upload className="h-3.5 w-3.5 text-[#6B8F71]" />
                {uploadingSubFile ? "Uploading File..." : "Attach Submission File"}
                <input
                  type="file"
                  className="hidden"
                  disabled={uploadingSubFile}
                  onChange={(e) => void handleUploadSubmissionFile(e.target.files?.[0])}
                />
              </label>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSubmitTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submittingWork || uploadingSubFile}
                className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
              >
                {submittingWork ? "Submitting..." : "Submit Assignment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manager: Submissions & Evaluation Modal */}
      <Dialog open={submissionsModalOpen} onOpenChange={setSubmissionsModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Submissions: {submissionsData?.assignment.title || ""}
            </DialogTitle>
            <DialogDescription>
              Max Marks: {submissionsData?.assignment.maxMarks || 100}
            </DialogDescription>
          </DialogHeader>

          {submissionsData && (
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", `All (${submissionsData.stats.total})`],
                  ["pending", `Pending Eval (${submissionsData.stats.pendingEvaluation})`],
                  ["submitted", `Submitted (${submissionsData.stats.submitted})`],
                  ["late", `Late (${submissionsData.stats.late})`],
                  ["evaluated", `Evaluated (${submissionsData.stats.evaluated})`],
                  ["not_submitted", `Not Submitted (${submissionsData.stats.notSubmitted})`],
                ] as const
              ).map(([key, label]) => (
                <Button
                  key={key}
                  size="sm"
                  variant={subFilter === key ? "default" : "outline"}
                  onClick={() =>
                    void openSubmissionsModal(submissionsData.assignment.id, key)
                  }
                  className={
                    subFilter === key
                      ? "bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                      : ""
                  }
                >
                  {label}
                </Button>
              ))}
            </div>
          )}

          {loadingSubmissions ? (
            <p className="py-8 text-center text-sm text-[#6B7280]">
              Loading student submissions...
            </p>
          ) : !submissionsData || submissionsData.submissions.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6B7280]">
              No student records match this filter.
            </p>
          ) : (
            <div className="space-y-4">
              {submissionsData.submissions.map((sub) => {
                const draft = gradeDrafts[sub.id] || { marks: "", feedback: "" };
                const canGrade = sub.status !== "not_submitted";

                return (
                  <div
                    key={sub.id}
                    className="space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#1F2937]">
                          {sub.student?.name || "Student"}{" "}
                          <span className="font-normal text-xs text-[#6B7280]">
                            ({sub.student?.email || ""})
                          </span>
                        </p>
                        {sub.submittedAt && (
                          <p className="text-xs text-[#6B7280]">
                            Attempt #{sub.attemptNumber} • Submitted{" "}
                            {formatDate(sub.submittedAt)}
                          </p>
                        )}
                      </div>
                      {submissionBadge(sub.status)}
                    </div>

                    {sub.textResponse && (
                      <p className="whitespace-pre-line rounded-lg border border-[#E5E7EB] bg-white p-3 text-xs text-[#374151]">
                        {sub.textResponse}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {sub.externalLink && (
                        <a
                          href={sub.externalLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#4B6B50] underline"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          External Link
                        </a>
                      )}
                      {sub.files.map((f, idx) => (
                        <a
                          key={`${f.url}-${idx}`}
                          href={f.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937]"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#6B8F71]" />
                          {f.title}
                        </a>
                      ))}
                    </div>

                    {canGrade && (
                      <div className="grid gap-2 border-t border-[#E5E7EB] pt-3 sm:grid-cols-4">
                        <Input
                          type="number"
                          min={0}
                          max={submissionsData.assignment.maxMarks}
                          value={draft.marks}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [sub.id]: { ...draft, marks: e.target.value },
                            }))
                          }
                          placeholder={`Marks / ${submissionsData.assignment.maxMarks}`}
                          className="bg-white"
                        />
                        <Input
                          value={draft.feedback}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [sub.id]: { ...draft, feedback: e.target.value },
                            }))
                          }
                          placeholder="Evaluation feedback..."
                          className="bg-white sm:col-span-2"
                        />
                        <Button
                          size="sm"
                          disabled={evaluatingId === sub.id || draft.marks === ""}
                          onClick={() => void handleEvaluate(sub)}
                          className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {evaluatingId === sub.id ? "Saving..." : "Save Grade"}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Assignment Confirmation */}
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Assignment"
        description={`Are you sure you want to delete "${deleteTarget?.title || ""}" and all its student submissions? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => void handleDeleteAssignment()}
      />
    </div>
  );
}
