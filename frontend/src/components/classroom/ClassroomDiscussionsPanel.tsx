"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit2,
  Eye,
  EyeOff,
  ExternalLink,
  MessageSquare,
  Paperclip,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { useAuth } from "@/providers/AuthProvider";
import {
  createDiscussion,
  createDiscussionReply,
  deleteDiscussion,
  deleteDiscussionReply,
  getCourseDiscussions,
  updateDiscussion,
  updateDiscussionReply,
  uploadClassroomResource,
} from "@/lib/services/classroom.service";
import type {
  ClassroomDiscussion,
  ClassroomDiscussionReply,
  ClassroomDiscussionsData,
} from "@/types";

interface ClassroomDiscussionsPanelProps {
  courseId: string;
  role: "student" | "instructor" | "admin";
}

type DiscussionFilter = "all" | "open" | "resolved" | "unanswered";

type DeleteTarget =
  | { kind: "discussion"; discussionId: string; title: string }
  | { kind: "reply"; discussionId: string; replyId: string; title: string };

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

export function ClassroomDiscussionsPanel({
  courseId,
  role,
}: ClassroomDiscussionsPanelProps) {
  const { user } = useAuth();
  const currentUserId = user?.id || "";
  const isManager = role === "instructor" || role === "admin";
  const isAdmin = role === "admin";

  const [data, setData] = useState<ClassroomDiscussionsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [statusFilter, setStatusFilter] = useState<DiscussionFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Ask / Edit Question modal
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingDiscussion, setEditingDiscussion] =
    useState<ClassroomDiscussion | null>(null);
  const [qTitle, setQTitle] = useState("");
  const [qDescription, setQDescription] = useState("");
  const [qAttachmentTitle, setQAttachmentTitle] = useState("");
  const [qAttachmentUrl, setQAttachmentUrl] = useState("");
  const [qAttachmentPublicId, setQAttachmentPublicId] = useState("");
  const [qAttachmentType, setQAttachmentType] = useState("");
  const [uploadingQFile, setUploadingQFile] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState(false);

  // Reply state per thread
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submittingReplyFor, setSubmittingReplyFor] = useState<string | null>(null);

  // Edit Reply modal
  const [editingReplyCtx, setEditingReplyCtx] = useState<{
    discussionId: string;
    reply: ClassroomDiscussionReply;
  } | null>(null);
  const [editReplyBody, setEditReplyBody] = useState("");
  const [savingReplyEdit, setSavingReplyEdit] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const reloadDiscussions = useCallback(async () => {
    try {
      const result = await getCourseDiscussions(courseId);
      setData(result);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load course discussions."
      );
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    let active = true;
    getCourseDiscussions(courseId)
      .then((result) => {
        if (!active) return;
        setData(result);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load course discussions."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  const filteredDiscussions = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.discussions.filter((item) => {
      if (statusFilter === "open" && item.status !== "open") return false;
      if (statusFilter === "resolved" && item.status !== "resolved") return false;
      if (statusFilter === "unanswered" && item.replyCount > 0) return false;

      if (q) {
        const inTitle = item.title.toLowerCase().includes(q);
        const inDesc = item.description.toLowerCase().includes(q);
        const inReplies = item.replies.some((r) => r.body.toLowerCase().includes(q));
        if (!inTitle && !inDesc && !inReplies) return false;
      }
      return true;
    });
  }, [data, statusFilter, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openAskModal = () => {
    setEditingDiscussion(null);
    setQTitle("");
    setQDescription("");
    setQAttachmentTitle("");
    setQAttachmentUrl("");
    setQAttachmentPublicId("");
    setQAttachmentType("");
    setQuestionModalOpen(true);
  };

  const openEditQuestionModal = (item: ClassroomDiscussion) => {
    setEditingDiscussion(item);
    setQTitle(item.title);
    setQDescription(item.description);
    setQAttachmentTitle(item.attachment?.title || "");
    setQAttachmentUrl(item.attachment?.url || "");
    setQAttachmentPublicId(item.attachment?.publicId || "");
    setQAttachmentType(item.attachment?.fileType || "");
    setQuestionModalOpen(true);
  };

  const handleQuestionFileUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingQFile(true);
    setFeedback(null);
    try {
      const uploaded = await uploadClassroomResource(file);
      setQAttachmentUrl(uploaded.secureUrl || uploaded.url);
      setQAttachmentPublicId(uploaded.publicId || "");
      setQAttachmentType(uploaded.format || "file");
      if (!qAttachmentTitle) {
        setQAttachmentTitle(file.name);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Attachment upload failed.",
      });
    } finally {
      setUploadingQFile(false);
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingQuestion(true);
    setFeedback(null);
    try {
      const attachment = qAttachmentUrl.trim()
        ? {
            title: qAttachmentTitle.trim() || "Attachment",
            url: qAttachmentUrl.trim(),
            publicId: qAttachmentPublicId,
            fileType: qAttachmentType,
          }
        : null;

      if (editingDiscussion) {
        await updateDiscussion(courseId, editingDiscussion.id, {
          title: qTitle.trim(),
          description: qDescription.trim(),
          attachment,
        });
        setFeedback({ type: "success", message: "Question updated successfully." });
      } else {
        const created = await createDiscussion(courseId, {
          title: qTitle.trim(),
          description: qDescription.trim(),
          attachment,
        });
        setExpandedIds((prev) => ({ ...prev, [created.id]: true }));
        setFeedback({ type: "success", message: "Question posted to classroom Q&A." });
      }
      setQuestionModalOpen(false);
      await reloadDiscussions();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save question.",
      });
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleTogglePin = async (item: ClassroomDiscussion) => {
    try {
      await updateDiscussion(courseId, item.id, { isPinned: !item.isPinned });
      setFeedback({
        type: "success",
        message: item.isPinned ? "Discussion unpinned." : "Discussion pinned.",
      });
      await reloadDiscussions();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update pin status.",
      });
    }
  };

  const handleToggleResolved = async (item: ClassroomDiscussion) => {
    const nextStatus = item.status === "resolved" ? "open" : "resolved";
    try {
      await updateDiscussion(courseId, item.id, { status: nextStatus });
      setFeedback({
        type: "success",
        message:
          nextStatus === "resolved"
            ? "Discussion marked as resolved."
            : "Discussion reopened.",
      });
      await reloadDiscussions();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update status.",
      });
    }
  };

  const handleToggleHiddenDiscussion = async (item: ClassroomDiscussion) => {
    try {
      await updateDiscussion(courseId, item.id, { isHidden: !item.isHidden });
      setFeedback({
        type: "success",
        message: item.isHidden
          ? "Discussion is now visible."
          : "Discussion hidden by moderator.",
      });
      await reloadDiscussions();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to moderate discussion.",
      });
    }
  };

  const handlePostReply = async (discussionId: string) => {
    const body = (replyDrafts[discussionId] || "").trim();
    if (!body) return;
    setSubmittingReplyFor(discussionId);
    setFeedback(null);
    try {
      await createDiscussionReply(courseId, discussionId, { body });
      setReplyDrafts((prev) => ({ ...prev, [discussionId]: "" }));
      setFeedback({ type: "success", message: "Reply posted." });
      await reloadDiscussions();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to post reply.",
      });
    } finally {
      setSubmittingReplyFor(null);
    }
  };

  const handleSaveReplyEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReplyCtx || !editReplyBody.trim()) return;
    setSavingReplyEdit(true);
    setFeedback(null);
    try {
      await updateDiscussionReply(
        courseId,
        editingReplyCtx.discussionId,
        editingReplyCtx.reply.id,
        { body: editReplyBody.trim() }
      );
      setEditingReplyCtx(null);
      setFeedback({ type: "success", message: "Reply updated." });
      await reloadDiscussions();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update reply.",
      });
    } finally {
      setSavingReplyEdit(false);
    }
  };

  const handleToggleHiddenReply = async (
    discussionId: string,
    reply: ClassroomDiscussionReply
  ) => {
    try {
      await updateDiscussionReply(courseId, discussionId, reply.id, {
        isHidden: !reply.isHidden,
      });
      setFeedback({
        type: "success",
        message: reply.isHidden ? "Reply restored." : "Reply hidden by moderator.",
      });
      await reloadDiscussions();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to moderate reply.",
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      if (target.kind === "discussion") {
        await deleteDiscussion(courseId, target.discussionId);
        setFeedback({ type: "success", message: "Discussion deleted." });
      } else {
        await deleteDiscussionReply(courseId, target.discussionId, target.replyId);
        setFeedback({ type: "success", message: "Reply deleted." });
      }
      await reloadDiscussions();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Delete failed.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#6B7280]">
        Loading course discussions...
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
        <AlertCircle className="mx-auto mb-2 h-8 w-8 text-amber-600" />
        <p className="text-sm text-[#4B5563]">
          {errorMsg || "Unable to load discussions."}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="mt-4"
          onClick={() => {
            setIsLoading(true);
            void reloadDiscussions();
          }}
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  const { stats } = data;

  return (
    <div className="space-y-4">
      {/* Header & Ask Question */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#1F2937]">
            Course Discussions & Q&A
          </h2>
          <p className="text-xs text-[#6B7280]">
            Ask course questions, share code or resource attachments, and collaborate
            with your instructor.
          </p>
        </div>
        <Button
          onClick={openAskModal}
          className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
        >
          <Plus className="h-4 w-4" />
          Ask Question
        </Button>
      </div>

      {/* Feedback Banner */}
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

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions or replies..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["all", `All (${stats.total})`],
              ["open", `Open (${stats.open})`],
              ["resolved", `Resolved (${stats.resolved})`],
              ["unanswered", `Unanswered (${stats.unanswered})`],
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              size="sm"
              variant={statusFilter === key ? "default" : "outline"}
              onClick={() => setStatusFilter(key)}
              className={
                statusFilter === key
                  ? "bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                  : ""
              }
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {/* Discussions List */}
      {filteredDiscussions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
          <MessageSquare className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
          <h3 className="text-base font-semibold text-[#1F2937]">
            No Discussions Yet
          </h3>
          <p className="mt-1 text-sm text-[#6B7280]">
            {searchQuery || statusFilter !== "all"
              ? "Try adjusting your search or filter."
              : "Start a conversation by asking the first question in this course."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDiscussions.map((item) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            const isOwnQuestion =
              Boolean(currentUserId) && item.author?.id === currentUserId;
            const canEditOrDeleteQuestion = isOwnQuestion || isAdmin;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                  item.isHidden
                    ? "border-red-200 bg-red-50/40"
                    : item.isPinned
                      ? "border-[#6B8F71] ring-1 ring-[#6B8F71]/25"
                      : "border-[#E5E7EB]"
                }`}
              >
                {/* Card Header */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.isPinned && (
                        <Badge className="bg-[#6B8F71] text-white hover:bg-[#6B8F71]">
                          <Pin className="mr-1 h-3 w-3" />
                          Pinned
                        </Badge>
                      )}
                      {item.status === "resolved" ? (
                        <Badge className="bg-[#EEF3EE] text-[#4B6B50] hover:bg-[#EEF3EE]">
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Resolved
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-amber-300 text-amber-800">
                          Open
                        </Badge>
                      )}
                      {item.isHidden && (
                        <Badge variant="destructive">Hidden (Moderated)</Badge>
                      )}
                      <span className="text-xs text-[#6B7280]">
                        {item.replyCount} {item.replyCount === 1 ? "reply" : "replies"}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      className="text-left text-base font-semibold text-[#1F2937] hover:text-[#4B6B50]"
                    >
                      {item.title}
                    </button>

                    <p className="text-xs text-[#6B7280]">
                      Asked by{" "}
                      <strong className="font-medium text-[#1F2937]">
                        {item.author?.name || "Student"}
                      </strong>{" "}
                      ({item.author?.role || "student"}) • {formatDate(item.createdAt)}
                    </p>
                  </div>

                  {/* Card Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {isManager && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleTogglePin(item)}
                          title={item.isPinned ? "Unpin" : "Pin"}
                        >
                          <Pin className="h-3.5 w-3.5" />
                          {item.isPinned ? "Unpin" : "Pin"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleToggleResolved(item)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#6B8F71]" />
                          {item.status === "resolved" ? "Reopen" : "Resolve"}
                        </Button>
                      </>
                    )}
                    {isAdmin && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleToggleHiddenDiscussion(item)}
                        title={item.isHidden ? "Restore discussion" : "Hide discussion"}
                      >
                        {item.isHidden ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    )}
                    {canEditOrDeleteQuestion && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditQuestionModal(item)}
                          aria-label={`Edit ${item.title}`}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() =>
                            setDeleteTarget({
                              kind: "discussion",
                              discussionId: item.id,
                              title: item.title,
                            })
                          }
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleExpand(item.id)}
                    >
                      {isExpanded ? (
                        <>
                          Hide Thread <ChevronUp className="ml-1 h-4 w-4" />
                        </>
                      ) : (
                        <>
                          View Thread <ChevronDown className="ml-1 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Preview snippet when collapsed */}
                {!isExpanded && (
                  <p className="mt-2 line-clamp-2 text-sm text-[#4B5563]">
                    {item.description}
                  </p>
                )}

                {/* Expanded Thread */}
                {isExpanded && (
                  <div className="mt-4 space-y-4 border-t border-[#E5E7EB] pt-4">
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#374151]">
                      {item.description}
                    </p>

                    {item.attachment?.url && (
                      <a
                        href={item.attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAF9] px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]"
                      >
                        <Paperclip className="h-3.5 w-3.5 text-[#6B8F71]" />
                        {item.attachment.title || "View Attachment"}
                        <ExternalLink className="h-3 w-3 text-[#6B7280]" />
                      </a>
                    )}

                    {/* Replies */}
                    <div className="space-y-3 pl-2 sm:pl-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                        Replies ({item.replies.length})
                      </h4>

                      {item.replies.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAF9] p-4 text-xs text-[#6B7280]">
                          No replies yet. Be the first to respond below.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {item.replies.map((reply) => {
                            const isOwnReply =
                              Boolean(currentUserId) &&
                              reply.author?.id === currentUserId;
                            const canModifyReply = isOwnReply || isAdmin;

                            return (
                              <div
                                key={reply.id}
                                className={`rounded-xl border p-3.5 ${
                                  reply.isHidden
                                    ? "border-red-200 bg-red-50/40"
                                    : reply.isInstructorReply
                                      ? "border-[#6B8F71]/40 bg-[#EEF3EE]/50"
                                      : "border-[#E5E7EB] bg-[#F9FAF9]"
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="font-semibold text-[#1F2937]">
                                      {reply.author?.name || "User"}
                                    </span>
                                    {reply.isInstructorReply && (
                                      <Badge className="bg-[#6B8F71] text-[10px] text-white">
                                        {reply.author?.role === "admin"
                                          ? "Admin"
                                          : "Instructor"}
                                      </Badge>
                                    )}
                                    {reply.isHidden && (
                                      <Badge variant="destructive" className="text-[10px]">
                                        Hidden
                                      </Badge>
                                    )}
                                    <span className="text-[#6B7280]">
                                      {formatDate(reply.createdAt)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {isAdmin && (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 px-2"
                                        onClick={() =>
                                          void handleToggleHiddenReply(item.id, reply)
                                        }
                                        title={reply.isHidden ? "Restore" : "Hide"}
                                      >
                                        {reply.isHidden ? (
                                          <Eye className="h-3.5 w-3.5" />
                                        ) : (
                                          <EyeOff className="h-3.5 w-3.5" />
                                        )}
                                      </Button>
                                    )}
                                    {canModifyReply && (
                                      <>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-7 px-2"
                                          onClick={() => {
                                            setEditingReplyCtx({
                                              discussionId: item.id,
                                              reply,
                                            });
                                            setEditReplyBody(reply.body);
                                          }}
                                        >
                                          <Edit2 className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-7 px-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                                          onClick={() =>
                                            setDeleteTarget({
                                              kind: "reply",
                                              discussionId: item.id,
                                              replyId: reply.id,
                                              title: "this reply",
                                            })
                                          }
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </div>
                                <p className="mt-1.5 whitespace-pre-line text-sm text-[#374151]">
                                  {reply.body}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Reply Composer */}
                      <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-end">
                        <Textarea
                          rows={2}
                          value={replyDrafts[item.id] || ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="Write a helpful reply..."
                          className="flex-1 bg-white"
                        />
                        <Button
                          size="sm"
                          disabled={
                            submittingReplyFor === item.id ||
                            !(replyDrafts[item.id] || "").trim()
                          }
                          onClick={() => void handlePostReply(item.id)}
                          className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {submittingReplyFor === item.id ? "Posting..." : "Reply"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Ask / Edit Question Modal */}
      <Dialog open={questionModalOpen} onOpenChange={setQuestionModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingDiscussion ? "Edit Question" : "Ask a Classroom Question"}
            </DialogTitle>
            <DialogDescription>
              Provide a clear title and details so your instructor and peers can help.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveQuestion} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="qa-title">Question Title *</Label>
              <Input
                id="qa-title"
                required
                minLength={3}
                value={qTitle}
                onChange={(e) => setQTitle(e.target.value)}
                placeholder="e.g., How should we structure error handling in Lesson 3?"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qa-desc">Details *</Label>
              <Textarea
                id="qa-desc"
                required
                minLength={3}
                rows={4}
                value={qDescription}
                onChange={(e) => setQDescription(e.target.value)}
                placeholder="Describe what you tried and where you got stuck..."
              />
            </div>
            <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3">
              <Label className="text-xs font-semibold">Attachment (Optional)</Label>
              <Input
                value={qAttachmentTitle}
                onChange={(e) => setQAttachmentTitle(e.target.value)}
                placeholder="Attachment label (e.g., screenshot.png)"
              />
              <Input
                value={qAttachmentUrl}
                onChange={(e) => setQAttachmentUrl(e.target.value)}
                placeholder="Attachment URL (or upload below)"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]">
                <Upload className="h-3.5 w-3.5 text-[#6B8F71]" />
                {uploadingQFile ? "Uploading Attachment..." : "Upload File"}
                <input
                  type="file"
                  className="hidden"
                  disabled={uploadingQFile}
                  onChange={(e) => void handleQuestionFileUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuestionModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingQuestion || uploadingQFile}
                className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
              >
                {savingQuestion
                  ? "Saving..."
                  : editingDiscussion
                    ? "Save Changes"
                    : "Post Question"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Reply Modal */}
      <Dialog
        open={Boolean(editingReplyCtx)}
        onOpenChange={(open) => !open && setEditingReplyCtx(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Reply</DialogTitle>
            <DialogDescription>Update your reply message below.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveReplyEdit} className="space-y-4">
            <Textarea
              required
              rows={4}
              value={editReplyBody}
              onChange={(e) => setEditReplyBody(e.target.value)}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingReplyCtx(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingReplyEdit}
                className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
              >
                {savingReplyEdit ? "Saving..." : "Save Reply"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Confirmation"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title || ""}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
