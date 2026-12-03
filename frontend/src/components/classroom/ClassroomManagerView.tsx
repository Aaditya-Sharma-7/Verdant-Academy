"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  Bell,
  CheckCircle2,
  ClipboardList,
  Edit2,
  ExternalLink,
  FileQuestion,
  Film,
  FolderOpen,
  Megaphone,
  MessageSquare,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { PageLoadingState } from "@/components/common/LoadingState";
import { ClassroomVideoPlayer } from "@/components/classroom/ClassroomVideoPlayer";
import { ClassroomDiscussionsPanel } from "@/components/classroom/ClassroomDiscussionsPanel";
import { ClassroomAssignmentsPanel } from "@/components/classroom/ClassroomAssignmentsPanel";
import { ClassroomQuizzesPanel } from "@/components/classroom/ClassroomQuizzesPanel";
import {
  createClassroomPost,
  createRecordedClass,
  createStudyMaterial,
  deleteClassroomPost,
  deleteRecordedClass,
  deleteStudyMaterial,
  getCourseClassroom,
  updateClassroomPost,
  updateRecordedClass,
  updateStudyMaterial,
  uploadClassroomImage,
  uploadClassroomResource,
  uploadClassroomVideo,
} from "@/lib/services/classroom.service";
import type {
  ClassroomContentStatus,
  ClassroomData,
  ClassroomPost,
  ClassroomPostKind,
  ClassroomRecordedClass,
  ClassroomStudyMaterial,
} from "@/types";

interface ClassroomManagerViewProps {
  courseId: string;
  role: "instructor" | "admin";
}

type ManagerTab =
  | "recorded"
  | "announcements"
  | "notices"
  | "materials"
  | "discussions"
  | "assignments"
  | "quizzes";

type DeleteTarget =
  | { kind: "recorded"; id: string; title: string }
  | { kind: "post"; id: string; title: string; postKind: ClassroomPostKind }
  | { kind: "material"; id: string; title: string };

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

function statusBadgeClass(status: ClassroomContentStatus): string {
  if (status === "published") {
    return "bg-[#EEF3EE] text-[#4B6B50] hover:bg-[#EEF3EE]";
  }
  if (status === "archived") {
    return "bg-gray-200 text-gray-700 hover:bg-gray-200";
  }
  return "bg-amber-100 text-amber-800 hover:bg-amber-100";
}

export function ClassroomManagerView({ courseId, role }: ClassroomManagerViewProps) {
  const [classroom, setClassroom] = useState<ClassroomData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<ManagerTab>("recorded");

  // Preview video dialog
  const [previewClass, setPreviewClass] = useState<ClassroomRecordedClass | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  // Recorded class modal state
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassroomRecordedClass | null>(null);
  const [classTitle, setClassTitle] = useState("");
  const [classTopic, setClassTopic] = useState("");
  const [classDescription, setClassDescription] = useState("");
  const [classVideoUrl, setClassVideoUrl] = useState("");
  const [classVideoPublicId, setClassVideoPublicId] = useState("");
  const [classThumbnail, setClassThumbnail] = useState("");
  const [classDurationMinutes, setClassDurationMinutes] = useState("");
  const [classRecordedAt, setClassRecordedAt] = useState("");
  const [classStatus, setClassStatus] = useState<ClassroomContentStatus>("published");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [savingClass, setSavingClass] = useState(false);

  // Post (Announcement / Notice) modal state
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<ClassroomPost | null>(null);
  const [postKind, setPostKind] = useState<ClassroomPostKind>("announcement");
  const [postTitle, setPostTitle] = useState("");
  const [postDescription, setPostDescription] = useState("");
  const [postImportant, setPostImportant] = useState(false);
  const [postExpiresAt, setPostExpiresAt] = useState("");
  const [postAttachmentTitle, setPostAttachmentTitle] = useState("");
  const [postAttachmentUrl, setPostAttachmentUrl] = useState("");
  const [postAttachmentPublicId, setPostAttachmentPublicId] = useState("");
  const [postAttachmentType, setPostAttachmentType] = useState("");
  const [postStatus, setPostStatus] = useState<ClassroomContentStatus>("published");
  const [uploadingPostFile, setUploadingPostFile] = useState(false);
  const [savingPost, setSavingPost] = useState(false);

  // Study material modal state
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<ClassroomStudyMaterial | null>(null);
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialTopic, setMaterialTopic] = useState("");
  const [materialDescription, setMaterialDescription] = useState("");
  const [materialFileUrl, setMaterialFileUrl] = useState("");
  const [materialPublicId, setMaterialPublicId] = useState("");
  const [materialFileType, setMaterialFileType] = useState("pdf");
  const [materialFileSize, setMaterialFileSize] = useState(0);
  const [materialStatus, setMaterialStatus] = useState<ClassroomContentStatus>("published");
  const [uploadingMaterial, setUploadingMaterial] = useState(false);
  const [savingMaterial, setSavingMaterial] = useState(false);

  const reloadClassroom = useCallback(async () => {
    try {
      const data = await getCourseClassroom(courseId);
      setClassroom(data);
      setPageError(null);
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : "Failed to load course classroom."
      );
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    let active = true;
    getCourseClassroom(courseId)
      .then((data) => {
        if (!active) return;
        setClassroom(data);
        setPageError(null);
      })
      .catch((err) => {
        if (!active) return;
        setPageError(
          err instanceof Error ? err.message : "Failed to load course classroom."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  const backHref = role === "admin" ? "/admin/courses" : "/instructor/courses";

  // Recorded Class Modal Handlers
  const openNewClassModal = () => {
    setEditingClass(null);
    setClassTitle("");
    setClassTopic("Recorded Classes");
    setClassDescription("");
    setClassVideoUrl("");
    setClassVideoPublicId("");
    setClassThumbnail("");
    setClassDurationMinutes("");
    setClassRecordedAt(new Date().toISOString().slice(0, 10));
    setClassStatus("published");
    setClassModalOpen(true);
  };

  const openEditClassModal = (item: ClassroomRecordedClass) => {
    setEditingClass(item);
    setClassTitle(item.title);
    setClassTopic(item.topic || "Recorded Classes");
    setClassDescription(item.description || "");
    setClassVideoUrl(item.videoUrl || "");
    setClassVideoPublicId(item.videoPublicId || "");
    setClassThumbnail(item.thumbnail || "");
    setClassDurationMinutes(
      item.durationMinutes ? String(item.durationMinutes) : ""
    );
    setClassRecordedAt(toDateInputValue(item.recordedAt));
    setClassStatus(item.status || "published");
    setClassModalOpen(true);
  };

  const handleVideoUpload = async (file?: File | null) => {
    if (!file) return;
    if (file.size > 1024 * 1024 * 1024) {
      setFeedback({
        type: "error",
        message: "Video file exceeds the 1GB upload limit. Please compress the video or attach a YouTube/Vimeo URL.",
      });
      return;
    }
    setUploadingVideo(true);
    setFeedback(null);
    try {
      const uploaded = await uploadClassroomVideo(file);
      setClassVideoUrl(uploaded.secureUrl || uploaded.url);
      setClassVideoPublicId(uploaded.publicId || "");
      if (uploaded.duration && !classDurationMinutes) {
        setClassDurationMinutes(String(Math.max(1, Math.round(uploaded.duration / 60))));
      }
      setFeedback({ type: "success", message: "Video uploaded successfully." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Video upload failed.",
      });
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleThumbUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingThumb(true);
    setFeedback(null);
    try {
      const uploaded = await uploadClassroomImage(file);
      setClassThumbnail(uploaded.secureUrl || uploaded.url);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Thumbnail upload failed.",
      });
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingClass(true);
    setFeedback(null);
    try {
      const mins = Number(classDurationMinutes) || 0;
      const payload = {
        title: classTitle.trim(),
        topic: classTopic.trim() || "Recorded Classes",
        description: classDescription.trim(),
        videoUrl: classVideoUrl.trim(),
        videoPublicId: classVideoPublicId || undefined,
        thumbnail: classThumbnail.trim(),
        durationMinutes: mins,
        duration: mins > 0 ? `${mins}m` : "",
        recordedAt: classRecordedAt ? new Date(classRecordedAt).toISOString() : undefined,
        status: classStatus,
      };

      if (editingClass) {
        await updateRecordedClass(courseId, editingClass.id, payload);
        setFeedback({ type: "success", message: "Recorded class updated." });
      } else {
        await createRecordedClass(courseId, payload);
        setFeedback({ type: "success", message: "Recorded class added to classroom." });
      }
      setClassModalOpen(false);
      await reloadClassroom();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save recorded class.",
      });
    } finally {
      setSavingClass(false);
    }
  };

  const handleQuickClassStatus = async (
    item: ClassroomRecordedClass,
    nextStatus: ClassroomContentStatus
  ) => {
    try {
      await updateRecordedClass(courseId, item.id, { status: nextStatus });
      setFeedback({
        type: "success",
        message: `"${item.title}" moved to ${nextStatus}.`,
      });
      await reloadClassroom();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update status.",
      });
    }
  };

  // Post Modal Handlers
  const openNewPostModal = (kind: ClassroomPostKind) => {
    setEditingPost(null);
    setPostKind(kind);
    setPostTitle("");
    setPostDescription("");
    setPostImportant(false);
    setPostExpiresAt("");
    setPostAttachmentTitle("");
    setPostAttachmentUrl("");
    setPostAttachmentPublicId("");
    setPostAttachmentType("");
    setPostStatus("published");
    setPostModalOpen(true);
  };

  const openEditPostModal = (item: ClassroomPost) => {
    setEditingPost(item);
    setPostKind(item.kind);
    setPostTitle(item.title);
    setPostDescription(item.description);
    setPostImportant(item.isImportant);
    setPostExpiresAt(toDateInputValue(item.expiresAt));
    setPostAttachmentTitle(item.attachment?.title || "");
    setPostAttachmentUrl(item.attachment?.url || "");
    setPostAttachmentPublicId(item.attachment?.publicId || "");
    setPostAttachmentType(item.attachment?.fileType || "");
    setPostStatus(item.status || "published");
    setPostModalOpen(true);
  };

  const handlePostFileUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingPostFile(true);
    setFeedback(null);
    try {
      const uploaded = await uploadClassroomResource(file);
      setPostAttachmentUrl(uploaded.secureUrl || uploaded.url);
      setPostAttachmentPublicId(uploaded.publicId || "");
      setPostAttachmentType(uploaded.format || "file");
      if (!postAttachmentTitle) {
        setPostAttachmentTitle(file.name);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Attachment upload failed.",
      });
    } finally {
      setUploadingPostFile(false);
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPost(true);
    setFeedback(null);
    try {
      const payload = {
        kind: postKind,
        title: postTitle.trim(),
        description: postDescription.trim(),
        isImportant: postImportant,
        expiresAt:
          postKind === "notice" && postExpiresAt
            ? new Date(`${postExpiresAt}T23:59:59`).toISOString()
            : null,
        attachment: postAttachmentUrl.trim()
          ? {
              title: postAttachmentTitle.trim() || "Attachment",
              url: postAttachmentUrl.trim(),
              publicId: postAttachmentPublicId,
              fileType: postAttachmentType,
            }
          : null,
        status: postStatus,
      };

      if (editingPost) {
        await updateClassroomPost(courseId, editingPost.id, payload);
        setFeedback({
          type: "success",
          message: `${postKind === "notice" ? "Notice" : "Announcement"} updated.`,
        });
      } else {
        await createClassroomPost(courseId, payload);
        setFeedback({
          type: "success",
          message: `${postKind === "notice" ? "Notice" : "Announcement"} created.`,
        });
      }
      setPostModalOpen(false);
      await reloadClassroom();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save post.",
      });
    } finally {
      setSavingPost(false);
    }
  };

  const handleQuickPostStatus = async (
    item: ClassroomPost,
    nextStatus: ClassroomContentStatus
  ) => {
    try {
      await updateClassroomPost(courseId, item.id, { status: nextStatus });
      setFeedback({
        type: "success",
        message: `"${item.title}" moved to ${nextStatus}.`,
      });
      await reloadClassroom();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update post status.",
      });
    }
  };

  // Study Material Modal Handlers
  const openNewMaterialModal = () => {
    setEditingMaterial(null);
    setMaterialTitle("");
    setMaterialTopic("General");
    setMaterialDescription("");
    setMaterialFileUrl("");
    setMaterialPublicId("");
    setMaterialFileType("pdf");
    setMaterialFileSize(0);
    setMaterialStatus("published");
    setMaterialModalOpen(true);
  };

  const openEditMaterialModal = (item: ClassroomStudyMaterial) => {
    setEditingMaterial(item);
    setMaterialTitle(item.title);
    setMaterialTopic(item.topic || "General");
    setMaterialDescription(item.description || "");
    setMaterialFileUrl(item.fileUrl);
    setMaterialPublicId(item.publicId || "");
    setMaterialFileType(item.fileType || "pdf");
    setMaterialFileSize(item.fileSize || 0);
    setMaterialStatus(item.status || "published");
    setMaterialModalOpen(true);
  };

  const handleMaterialUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingMaterial(true);
    setFeedback(null);
    try {
      const uploaded = await uploadClassroomResource(file);
      setMaterialFileUrl(uploaded.secureUrl || uploaded.url);
      setMaterialPublicId(uploaded.publicId || "");
      setMaterialFileType(uploaded.format || "pdf");
      setMaterialFileSize(uploaded.bytes || file.size || 0);
      if (!materialTitle) {
        setMaterialTitle(file.name.replace(/\.[^.]+$/, ""));
      }
      setFeedback({ type: "success", message: "Study material file uploaded." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "File upload failed.",
      });
    } finally {
      setUploadingMaterial(false);
    }
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMaterial(true);
    setFeedback(null);
    try {
      const payload = {
        title: materialTitle.trim(),
        topic: materialTopic.trim() || "General",
        description: materialDescription.trim(),
        fileUrl: materialFileUrl.trim(),
        publicId: materialPublicId,
        fileType: materialFileType.trim() || "pdf",
        fileSize: materialFileSize,
        status: materialStatus,
      };

      if (editingMaterial) {
        await updateStudyMaterial(courseId, editingMaterial.id, payload);
        setFeedback({ type: "success", message: "Study material updated." });
      } else {
        await createStudyMaterial(courseId, payload);
        setFeedback({ type: "success", message: "Study material added." });
      }
      setMaterialModalOpen(false);
      await reloadClassroom();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save study material.",
      });
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleQuickMaterialStatus = async (
    item: ClassroomStudyMaterial,
    nextStatus: ClassroomContentStatus
  ) => {
    try {
      await updateStudyMaterial(courseId, item.id, { status: nextStatus });
      setFeedback({
        type: "success",
        message: `"${item.title}" moved to ${nextStatus}.`,
      });
      await reloadClassroom();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update status.",
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      if (target.kind === "recorded") {
        await deleteRecordedClass(courseId, target.id);
      } else if (target.kind === "post") {
        await deleteClassroomPost(courseId, target.id);
      } else {
        await deleteStudyMaterial(courseId, target.id);
      }
      setFeedback({ type: "success", message: `"${target.title}" deleted.` });
      await reloadClassroom();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Delete failed.",
      });
    }
  };

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (pageError || !classroom) {
    return (
      <div className="mx-auto max-w-2xl py-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-amber-600" />
          <h1 className="text-xl font-semibold text-[#1F2937]">
            Unable to Open Classroom Manager
          </h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            {pageError || "Course classroom could not be loaded."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button asChild variant="outline">
              <Link href={backHref}>
                <ArrowLeft className="h-4 w-4" />
                Back to Courses
              </Link>
            </Button>
            <Button
              onClick={() => {
                setIsLoading(true);
                void reloadClassroom();
              }}
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { course, recordedClasses, announcements, notices, studyMaterials } = classroom;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-gradient-to-br from-[#F9FAF9] via-white to-[#EEF3EE] p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={backHref}>
                  <ArrowLeft className="h-4 w-4" />
                  Back to Courses
                </Link>
              </Button>
              <Badge className="bg-[#EEF3EE] text-[#4B6B50] hover:bg-[#EEF3EE]">
                {role === "admin" ? (
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Admin Classroom Moderation
                  </span>
                ) : (
                  "Instructor Classroom Manager"
                )}
              </Badge>
              <Badge variant="outline" className="capitalize">
                Course: {course.status}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
              {course.title}
            </h1>
            <p className="text-sm text-[#6B7280]">
              Manage recorded classes, course announcements, notices, and study materials.
              Only published items are visible to enrolled students.
              {role === "admin" && course.instructor?.name
                ? ` Instructor: ${course.instructor.name}.`
                : ""}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void reloadClassroom()}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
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
          <span className="inline-flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-[#4B6B50]" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-600" />
            )}
            {feedback.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as ManagerTab)}
        className="space-y-5"
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1.5 rounded-xl border border-[#E5E7EB] bg-white p-1.5">
          <TabsTrigger value="recorded" className="gap-1.5">
            <Film className="h-4 w-4" />
            Recorded Classes ({recordedClasses.length})
          </TabsTrigger>
          <TabsTrigger value="announcements" className="gap-1.5">
            <Megaphone className="h-4 w-4" />
            Announcements ({announcements.length})
          </TabsTrigger>
          <TabsTrigger value="notices" className="gap-1.5">
            <Bell className="h-4 w-4" />
            Notices ({notices.length})
          </TabsTrigger>
          <TabsTrigger value="materials" className="gap-1.5">
            <FolderOpen className="h-4 w-4" />
            Study Materials ({studyMaterials.length})
          </TabsTrigger>
          <TabsTrigger value="discussions" className="gap-1.5">
            <MessageSquare className="h-4 w-4" />
            Discussions & Q&A
          </TabsTrigger>
          <TabsTrigger value="assignments" className="gap-1.5">
            <ClipboardList className="h-4 w-4" />
            Assignments
          </TabsTrigger>
          <TabsTrigger value="quizzes" className="gap-1.5">
            <FileQuestion className="h-4 w-4" />
            Quizzes
          </TabsTrigger>
        </TabsList>

        {/* RECORDED CLASSES TAB */}
        <TabsContent value="recorded" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#1F2937]">Recorded Classes</h2>
              <p className="text-xs text-[#6B7280]">
                Upload MP4/WebM/MOV videos or attach YouTube, Vimeo, or custom video URLs.
              </p>
            </div>
            <Button
              onClick={openNewClassModal}
              className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
            >
              <Plus className="h-4 w-4" />
              Add Recorded Class
            </Button>
          </div>

          {recordedClasses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
              <Film className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
              <p className="font-medium text-[#1F2937]">No recorded classes yet</p>
              <p className="mt-1 text-sm text-[#6B7280]">
                Add your first recorded lecture to make it available in the student
                classroom.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recordedClasses.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={`capitalize ${statusBadgeClass(item.status)}`}>
                        {item.status}
                      </Badge>
                      <Badge variant="outline">{item.topic || "Recorded Classes"}</Badge>
                      {item.duration && (
                        <span className="text-xs text-[#6B7280]">{item.duration}</span>
                      )}
                      <span className="text-xs text-[#6B7280]">
                        • {formatDate(item.recordedAt)}
                      </span>
                    </div>
                    <h3 className="truncate text-base font-semibold text-[#1F2937]">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="line-clamp-1 text-xs text-[#6B7280]">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewClass(item)}
                    >
                      <PlayCircle className="h-4 w-4" />
                      Preview
                    </Button>
                    {item.status !== "published" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleQuickClassStatus(item, "published")}
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleQuickClassStatus(item, "archived")}
                      >
                        <Archive className="h-4 w-4" />
                        Archive
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditClassModal(item)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() =>
                        setDeleteTarget({
                          kind: "recorded",
                          id: item.id,
                          title: item.title,
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ANNOUNCEMENTS TAB */}
        <TabsContent value="announcements" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#1F2937]">
                Course Announcements
              </h2>
              <p className="text-xs text-[#6B7280]">
                Post course-specific updates, mark important items, or save drafts.
              </p>
            </div>
            <Button
              onClick={() => openNewPostModal("announcement")}
              className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
            >
              <Plus className="h-4 w-4" />
              New Announcement
            </Button>
          </div>

          {announcements.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
              <Megaphone className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
              <p className="font-medium text-[#1F2937]">No announcements yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {announcements.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className={`capitalize ${statusBadgeClass(item.status)}`}>
                          {item.status}
                        </Badge>
                        {item.isImportant && (
                          <Badge className="bg-[#6B8F71] text-white">Important</Badge>
                        )}
                        <span className="text-xs text-[#6B7280]">
                          {formatDate(item.publishDate)}
                          {item.author?.name ? ` • By ${item.author.name}` : ""}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#1F2937]">
                        {item.title}
                      </h3>
                      <p className="whitespace-pre-line text-sm text-[#4B5563]">
                        {item.description}
                      </p>
                      {item.attachment?.url && (
                        <a
                          href={item.attachment.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B6B50] underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {item.attachment.title || "Attachment"}
                        </a>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {item.status !== "published" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleQuickPostStatus(item, "published")}
                        >
                          Publish
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleQuickPostStatus(item, "archived")}
                        >
                          Archive
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditPostModal(item)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() =>
                          setDeleteTarget({
                            kind: "post",
                            id: item.id,
                            title: item.title,
                            postKind: "announcement",
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* NOTICES TAB */}
        <TabsContent value="notices" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#1F2937]">Course Notices</h2>
              <p className="text-xs text-[#6B7280]">
                Publish notices with optional attachments and expiry dates.
              </p>
            </div>
            <Button
              onClick={() => openNewPostModal("notice")}
              className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
            >
              <Plus className="h-4 w-4" />
              New Notice
            </Button>
          </div>

          {notices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
              <Bell className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
              <p className="font-medium text-[#1F2937]">No notices yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notices.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className={`capitalize ${statusBadgeClass(item.status)}`}>
                          {item.status}
                        </Badge>
                        {item.isExpired ? (
                          <Badge variant="secondary">Expired</Badge>
                        ) : (
                          <Badge variant="outline" className="border-[#6B8F71] text-[#4B6B50]">
                            Active
                          </Badge>
                        )}
                        <span className="text-xs text-[#6B7280]">
                          Posted {formatDate(item.publishDate)}
                          {item.expiresAt ? ` • Expires ${formatDate(item.expiresAt)}` : ""}
                          {item.author?.name ? ` • By ${item.author.name}` : ""}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#1F2937]">
                        {item.title}
                      </h3>
                      <p className="whitespace-pre-line text-sm text-[#4B5563]">
                        {item.description}
                      </p>
                      {item.attachment?.url && (
                        <a
                          href={item.attachment.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B6B50] underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {item.attachment.title || "Attachment"}
                        </a>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {item.status !== "published" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleQuickPostStatus(item, "published")}
                        >
                          Publish
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleQuickPostStatus(item, "archived")}
                        >
                          Archive
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditPostModal(item)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() =>
                          setDeleteTarget({
                            kind: "post",
                            id: item.id,
                            title: item.title,
                            postKind: "notice",
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* STUDY MATERIALS TAB */}
        <TabsContent value="materials" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#1F2937]">Study Materials</h2>
              <p className="text-xs text-[#6B7280]">
                Upload PDFs, notes, slides, and reference documents for students.
              </p>
            </div>
            <Button
              onClick={openNewMaterialModal}
              className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
            >
              <Plus className="h-4 w-4" />
              Add Study Material
            </Button>
          </div>

          {studyMaterials.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
              <FolderOpen className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
              <p className="font-medium text-[#1F2937]">No study materials yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {studyMaterials.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={`capitalize ${statusBadgeClass(item.status)}`}>
                        {item.status}
                      </Badge>
                      <Badge variant="outline" className="uppercase">
                        {item.fileType || "File"}
                      </Badge>
                      <span className="text-xs text-[#6B7280]">
                        {item.topic || "General"}
                        {item.uploadedBy?.name ? ` • By ${item.uploadedBy.name}` : ""}
                      </span>
                    </div>
                    <h3 className="truncate text-base font-semibold text-[#1F2937]">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="line-clamp-1 text-xs text-[#6B7280]">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild size="sm" variant="outline">
                      <a href={item.fileUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4" />
                        Open
                      </a>
                    </Button>
                    {item.status !== "published" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleQuickMaterialStatus(item, "published")}
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleQuickMaterialStatus(item, "archived")}
                      >
                        Archive
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditMaterialModal(item)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() =>
                        setDeleteTarget({
                          kind: "material",
                          id: item.id,
                          title: item.title,
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* DISCUSSIONS & Q&A TAB */}
        <TabsContent value="discussions">
          <ClassroomDiscussionsPanel courseId={courseId} role={role} />
        </TabsContent>

        {/* ASSIGNMENTS TAB */}
        <TabsContent value="assignments">
          <ClassroomAssignmentsPanel courseId={courseId} role={role} />
        </TabsContent>

        {/* QUIZZES TAB */}
        <TabsContent value="quizzes">
          <ClassroomQuizzesPanel courseId={courseId} role={role} />
        </TabsContent>
      </Tabs>

      {/* Preview Video Dialog */}
      <Dialog
        open={Boolean(previewClass)}
        onOpenChange={(open) => !open && setPreviewClass(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{previewClass?.title || "Class Preview"}</DialogTitle>
            <DialogDescription>
              {previewClass?.topic} • {formatDate(previewClass?.recordedAt)}
            </DialogDescription>
          </DialogHeader>
          {previewClass && (
            <ClassroomVideoPlayer
              videoUrl={previewClass.videoUrl}
              videoProvider={previewClass.videoProvider}
              thumbnail={previewClass.thumbnail}
              title={previewClass.title}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Recorded Class Create/Edit Modal */}
      <Dialog open={classModalOpen} onOpenChange={setClassModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingClass ? "Edit Recorded Class" : "Add Recorded Class"}
            </DialogTitle>
            <DialogDescription>
              Upload a recorded video file or provide a supported video URL.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveClass} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rc-title">Class Title *</Label>
              <Input
                id="rc-title"
                required
                value={classTitle}
                onChange={(e) => setClassTitle(e.target.value)}
                placeholder="e.g., Week 3: State Management Patterns"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rc-topic">Topic / Module</Label>
                <Input
                  id="rc-topic"
                  value={classTopic}
                  onChange={(e) => setClassTopic(e.target.value)}
                  placeholder="e.g., Module 3"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rc-status">Status</Label>
                <select
                  id="rc-status"
                  value={classStatus}
                  onChange={(e) =>
                    setClassStatus(e.target.value as ClassroomContentStatus)
                  }
                  className="h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  <option value="published">Published (Visible to students)</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rc-video">Video URL or Upload Video *</Label>
              <Input
                id="rc-video"
                required
                value={classVideoUrl}
                onChange={(e) => setClassVideoUrl(e.target.value)}
                placeholder="https://... (YouTube, Vimeo, Cloudinary, or direct MP4)"
              />
              <label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAF9] px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]">
                <Upload className="h-3.5 w-3.5 text-[#6B8F71]" />
                {uploadingVideo ? "Uploading Video..." : "Upload Video File (MP4/WebM/MOV)"}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  disabled={uploadingVideo}
                  onChange={(e) => void handleVideoUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rc-duration">Duration (Minutes)</Label>
                <Input
                  id="rc-duration"
                  type="number"
                  min={0}
                  value={classDurationMinutes}
                  onChange={(e) => setClassDurationMinutes(e.target.value)}
                  placeholder="45"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rc-date">Recorded Date</Label>
                <Input
                  id="rc-date"
                  type="date"
                  value={classRecordedAt}
                  onChange={(e) => setClassRecordedAt(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rc-thumb">Thumbnail URL (Optional)</Label>
              <Input
                id="rc-thumb"
                value={classThumbnail}
                onChange={(e) => setClassThumbnail(e.target.value)}
                placeholder="https://..."
              />
              <label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAF9] px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]">
                <Upload className="h-3.5 w-3.5 text-[#6B8F71]" />
                {uploadingThumb ? "Uploading Thumbnail..." : "Upload Thumbnail Image"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploadingThumb}
                  onChange={(e) => void handleThumbUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rc-desc">Description</Label>
              <Textarea
                id="rc-desc"
                rows={3}
                value={classDescription}
                onChange={(e) => setClassDescription(e.target.value)}
                placeholder="Summary of topics covered in this recorded session..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setClassModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingClass || uploadingVideo || uploadingThumb}
                className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
              >
                {savingClass ? "Saving..." : editingClass ? "Save Changes" : "Add Class"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Post (Announcement / Notice) Create/Edit Modal */}
      <Dialog open={postModalOpen} onOpenChange={setPostModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPost
                ? `Edit ${postKind === "notice" ? "Notice" : "Announcement"}`
                : `New ${postKind === "notice" ? "Notice" : "Announcement"}`}
            </DialogTitle>
            <DialogDescription>
              Publish immediately or save as draft for students in this course.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSavePost} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="post-title">Title *</Label>
              <Input
                id="post-title"
                required
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="Enter a clear heading..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="post-desc">Description *</Label>
              <Textarea
                id="post-desc"
                required
                rows={4}
                value={postDescription}
                onChange={(e) => setPostDescription(e.target.value)}
                placeholder="Write the full message for enrolled students..."
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="post-status">Status</Label>
                <select
                  id="post-status"
                  value={postStatus}
                  onChange={(e) =>
                    setPostStatus(e.target.value as ClassroomContentStatus)
                  }
                  className="h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              {postKind === "notice" && (
                <div className="space-y-1.5">
                  <Label htmlFor="post-expiry">Expiry Date (Optional)</Label>
                  <Input
                    id="post-expiry"
                    type="date"
                    value={postExpiresAt}
                    onChange={(e) => setPostExpiresAt(e.target.value)}
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="post-important"
                checked={postImportant}
                onCheckedChange={(checked) => setPostImportant(Boolean(checked))}
              />
              <Label htmlFor="post-important" className="cursor-pointer font-normal">
                Highlight as {postKind === "notice" ? "priority notice" : "important announcement"}
              </Label>
            </div>
            <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3">
              <Label className="text-xs font-semibold">Attachment (Optional)</Label>
              <Input
                value={postAttachmentTitle}
                onChange={(e) => setPostAttachmentTitle(e.target.value)}
                placeholder="Attachment label (e.g., Schedule PDF)"
              />
              <Input
                value={postAttachmentUrl}
                onChange={(e) => setPostAttachmentUrl(e.target.value)}
                placeholder="Attachment URL (or upload below)"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]">
                <Upload className="h-3.5 w-3.5 text-[#6B8F71]" />
                {uploadingPostFile ? "Uploading Attachment..." : "Upload File"}
                <input
                  type="file"
                  className="hidden"
                  disabled={uploadingPostFile}
                  onChange={(e) => void handlePostFileUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPostModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingPost || uploadingPostFile}
                className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
              >
                {savingPost ? "Saving..." : editingPost ? "Save Changes" : "Publish / Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Study Material Create/Edit Modal */}
      <Dialog open={materialModalOpen} onOpenChange={setMaterialModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingMaterial ? "Edit Study Material" : "Add Study Material"}
            </DialogTitle>
            <DialogDescription>
              Upload a PDF, document, or archive, or attach an external resource URL.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveMaterial} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mat-title">Title *</Label>
              <Input
                id="mat-title"
                required
                value={materialTitle}
                onChange={(e) => setMaterialTitle(e.target.value)}
                placeholder="e.g., Week 2 Lecture Notes & Cheat Sheet"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mat-topic">Topic</Label>
                <Input
                  id="mat-topic"
                  value={materialTopic}
                  onChange={(e) => setMaterialTopic(e.target.value)}
                  placeholder="General"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mat-status">Status</Label>
                <select
                  id="mat-status"
                  value={materialStatus}
                  onChange={(e) =>
                    setMaterialStatus(e.target.value as ClassroomContentStatus)
                  }
                  className="h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mat-url">Resource File URL *</Label>
              <Input
                id="mat-url"
                required
                value={materialFileUrl}
                onChange={(e) => setMaterialFileUrl(e.target.value)}
                placeholder="https://... (or upload file below)"
              />
              <label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAF9] px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]">
                <Upload className="h-3.5 w-3.5 text-[#6B8F71]" />
                {uploadingMaterial ? "Uploading Resource..." : "Upload PDF / Document / ZIP"}
                <input
                  type="file"
                  className="hidden"
                  disabled={uploadingMaterial}
                  onChange={(e) => void handleMaterialUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mat-type">File Format</Label>
              <Input
                id="mat-type"
                value={materialFileType}
                onChange={(e) => setMaterialFileType(e.target.value)}
                placeholder="pdf"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mat-desc">Description</Label>
              <Textarea
                id="mat-desc"
                rows={3}
                value={materialDescription}
                onChange={(e) => setMaterialDescription(e.target.value)}
                placeholder="Optional notes about how to use this material..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMaterialModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingMaterial || uploadingMaterial}
                className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
              >
                {savingMaterial ? "Saving..." : editingMaterial ? "Save Changes" : "Add Material"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Classroom Item"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title || ""}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
