"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  FileQuestion,
  FileText,
  Film,
  FolderOpen,
  Lock,
  Megaphone,
  MessageSquare,
  PlayCircle,
  RefreshCw,
  Search,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageLoadingState } from "@/components/common/LoadingState";
import { ClassroomVideoPlayer } from "@/components/classroom/ClassroomVideoPlayer";
import { ClassroomDiscussionsPanel } from "@/components/classroom/ClassroomDiscussionsPanel";
import { ClassroomAssignmentsPanel } from "@/components/classroom/ClassroomAssignmentsPanel";
import { ClassroomQuizzesPanel } from "@/components/classroom/ClassroomQuizzesPanel";
import {
  getCourseClassroom,
  markClassroomPostAsRead,
} from "@/lib/services/classroom.service";
import type {
  ClassroomData,
  ClassroomPost,
  ClassroomRecordedClass,
  ClassroomStudyMaterial,
} from "@/types";

interface StudentClassroomViewProps {
  courseId: string;
}

type ClassroomTab =
  | "overview"
  | "recorded"
  | "announcements"
  | "notices"
  | "materials"
  | "discussions"
  | "assignments"
  | "quizzes";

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

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "File";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function StudentClassroomView({ courseId }: StudentClassroomViewProps) {
  const [classroom, setClassroom] = useState<ClassroomData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ClassroomTab>("overview");

  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [classSearch, setClassSearch] = useState("");
  const [classTopicFilter, setClassTopicFilter] = useState("all");
  const [classSort, setClassSort] = useState<"newest" | "oldest" | "order">("newest");

  const [noticeFilter, setNoticeFilter] = useState<"all" | "active" | "expired">("all");
  const [materialSearch, setMaterialSearch] = useState("");
  const [materialTopicFilter, setMaterialTopicFilter] = useState("all");
  const [markingPostId, setMarkingPostId] = useState<string | null>(null);

  const loadClassroomData = useCallback(async () => {
    try {
      const data = await getCourseClassroom(courseId);
      setClassroom(data);
      setErrorMessage(null);
      if (data.recordedClasses.length > 0) {
        setSelectedClassId((prev) =>
          prev && data.recordedClasses.some((c) => c.id === prev)
            ? prev
            : data.recordedClasses[0].id
        );
      } else {
        setSelectedClassId(null);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to load course classroom."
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
        setErrorMessage(null);
        if (data.recordedClasses.length > 0) {
          setSelectedClassId(data.recordedClasses[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to load course classroom."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage(null);
    void loadClassroomData();
  };

  const handleMarkAsRead = async (post: ClassroomPost) => {
    if (!post.isUnread || markingPostId === post.id) return;
    setMarkingPostId(post.id);
    try {
      await markClassroomPostAsRead(courseId, post.id);
      setClassroom((prev) => {
        if (!prev) return prev;
        const updatedAnnouncements = prev.announcements.map((item) =>
          item.id === post.id ? { ...item, isUnread: false } : item
        );
        const unreadCount = updatedAnnouncements.filter((item) => item.isUnread).length;
        return {
          ...prev,
          announcements: updatedAnnouncements,
          stats: {
            ...prev.stats,
            unreadAnnouncementCount: unreadCount,
          },
        };
      });
    } catch {
      // Non-fatal: keep UI responsive if mark-read fails
    } finally {
      setMarkingPostId(null);
    }
  };

  const classTopics = useMemo(() => {
    if (!classroom) return [];
    return Array.from(
      new Set(classroom.recordedClasses.map((item) => item.topic || "Recorded Classes"))
    );
  }, [classroom]);

  const filteredClasses = useMemo(() => {
    if (!classroom) return [];
    const q = classSearch.trim().toLowerCase();
    const list = classroom.recordedClasses.filter((item) => {
      const topic = item.topic || "Recorded Classes";
      const matchesTopic = classTopicFilter === "all" || topic === classTopicFilter;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        topic.toLowerCase().includes(q);
      return matchesTopic && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (classSort === "order") return (a.order || 0) - (b.order || 0);
      const timeA = new Date(a.recordedAt || a.createdAt || 0).getTime();
      const timeB = new Date(b.recordedAt || b.createdAt || 0).getTime();
      return classSort === "newest" ? timeB - timeA : timeA - timeB;
    });
  }, [classroom, classSearch, classTopicFilter, classSort]);

  const activeRecordedClass: ClassroomRecordedClass | null = useMemo(() => {
    if (!classroom || classroom.recordedClasses.length === 0) return null;
    return (
      classroom.recordedClasses.find((item) => item.id === selectedClassId) ||
      filteredClasses[0] ||
      classroom.recordedClasses[0]
    );
  }, [classroom, selectedClassId, filteredClasses]);

  const filteredNotices = useMemo(() => {
    if (!classroom) return [];
    return classroom.notices.filter((notice) => {
      if (noticeFilter === "active") return !notice.isExpired;
      if (noticeFilter === "expired") return notice.isExpired;
      return true;
    });
  }, [classroom, noticeFilter]);

  const materialTopics = useMemo(() => {
    if (!classroom) return [];
    return Array.from(
      new Set(classroom.studyMaterials.map((item) => item.topic || "General"))
    );
  }, [classroom]);

  const filteredMaterials = useMemo(() => {
    if (!classroom) return [];
    const q = materialSearch.trim().toLowerCase();
    return classroom.studyMaterials.filter((item) => {
      const topic = item.topic || "General";
      const matchesTopic = materialTopicFilter === "all" || topic === materialTopicFilter;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        topic.toLowerCase().includes(q);
      return matchesTopic && matchesSearch;
    });
  }, [classroom, materialSearch, materialTopicFilter]);

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (errorMessage || !classroom) {
    const isAccessDenied =
      errorMessage?.toLowerCase().includes("enrolled") ||
      errorMessage?.toLowerCase().includes("permission");
    return (
      <div className="mx-auto max-w-2xl py-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF3EE] text-[#4B6B50]">
            {isAccessDenied ? (
              <Lock className="h-7 w-7" />
            ) : (
              <AlertCircle className="h-7 w-7 text-amber-600" />
            )}
          </div>
          <h1 className="text-xl font-semibold text-[#1F2937]">
            {isAccessDenied ? "Enrollment Required" : "Unable to Open Classroom"}
          </h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            {errorMessage || "We could not load this course classroom."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild variant="outline">
              <Link href="/student/my-learning">
                <ArrowLeft className="h-4 w-4" />
                Back to My Learning
              </Link>
            </Button>
            {!isAccessDenied && (
              <Button onClick={handleRetry}>
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const { course, enrollment, stats, announcements } = classroom;

  const openRecordedClass = (item: ClassroomRecordedClass) => {
    setSelectedClassId(item.id);
    setActiveTab("recorded");
  };

  return (
    <div className="space-y-6">
      {/* Classroom Header */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-gradient-to-br from-[#F9FAF9] via-white to-[#EEF3EE] p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/student/my-learning">
                  <ArrowLeft className="h-4 w-4" />
                  My Learning
                </Link>
              </Button>
              {course.category?.name && (
                <Badge className="bg-[#EEF3EE] text-[#4B6B50] hover:bg-[#EEF3EE]">
                  {course.category.name}
                </Badge>
              )}
              {course.level && (
                <Badge variant="outline" className="capitalize">
                  {course.level}
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
              {course.title} — Classroom
            </h1>
            {course.subtitle && (
              <p className="max-w-3xl text-sm text-[#4B5563]">{course.subtitle}</p>
            )}
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#6B7280]">
              {course.instructor?.name && (
                <span className="inline-flex items-center gap-1.5">
                  <UserIcon className="h-3.5 w-3.5 text-[#6B8F71]" />
                  Instructor:{" "}
                  <strong className="font-medium text-[#1F2937]">
                    {course.instructor.name}
                  </strong>
                </span>
              )}
              {enrollment?.enrolledAt && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#6B8F71]" />
                  Enrolled: {formatDate(enrollment.enrolledAt)}
                </span>
              )}
              {enrollment?.expiresAt && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#6B8F71]" />
                  Access Until: {formatDate(enrollment.expiresAt)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="outline" size="sm">
              <Link href={`/student/learning/${course.slug || course.id}`}>
                <BookOpen className="h-4 w-4" />
                Curriculum Player
              </Link>
            </Button>
            <Button
              size="sm"
              onClick={() => setActiveTab("recorded")}
              className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
            >
              <PlayCircle className="h-4 w-4" />
              Watch Classes
            </Button>
          </div>
        </div>
      </div>

      {/* Classroom Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as ClassroomTab)}
        className="space-y-5"
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1.5 rounded-xl border border-[#E5E7EB] bg-white p-1.5">
          <TabsTrigger value="overview" className="gap-1.5">
            <Sparkles className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="recorded" className="gap-1.5">
            <Film className="h-4 w-4" />
            Recorded Classes
            <Badge variant="secondary" className="ml-1 text-[11px]">
              {stats.recordedClassesCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="announcements" className="gap-1.5">
            <Megaphone className="h-4 w-4" />
            Announcements
            {stats.unreadAnnouncementCount > 0 ? (
              <Badge className="ml-1 bg-[#6B8F71] text-[11px] text-white">
                {stats.unreadAnnouncementCount} new
              </Badge>
            ) : (
              <Badge variant="secondary" className="ml-1 text-[11px]">
                {stats.announcementsCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="notices" className="gap-1.5">
            <Bell className="h-4 w-4" />
            Notices
            <Badge variant="secondary" className="ml-1 text-[11px]">
              {stats.activeNoticesCount} active
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="materials" className="gap-1.5">
            <FolderOpen className="h-4 w-4" />
            Study Materials
            <Badge variant="secondary" className="ml-1 text-[11px]">
              {stats.studyMaterialsCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="discussions" className="gap-1.5">
            <MessageSquare className="h-4 w-4" />
            Discussions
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

        {/* 1. OVERVIEW */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setActiveTab("recorded")}
              className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-left transition hover:border-[#6B8F71]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B7280]">Recorded Classes</span>
                <Film className="h-4 w-4 text-[#6B8F71]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F2937]">
                {stats.recordedClassesCount}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">Available to watch</p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("announcements")}
              className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-left transition hover:border-[#6B8F71]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B7280]">Announcements</span>
                <Megaphone className="h-4 w-4 text-[#6B8F71]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F2937]">
                {stats.announcementsCount}
              </p>
              <p className="mt-1 text-xs text-[#4B6B50]">
                {stats.unreadAnnouncementCount > 0
                  ? `${stats.unreadAnnouncementCount} unread`
                  : "All caught up"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("notices")}
              className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-left transition hover:border-[#6B8F71]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B7280]">Course Notices</span>
                <Bell className="h-4 w-4 text-[#6B8F71]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F2937]">
                {stats.activeNoticesCount}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Active ({stats.noticesCount} total)
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("materials")}
              className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-left transition hover:border-[#6B8F71]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B7280]">Study Materials</span>
                <FolderOpen className="h-4 w-4 text-[#6B8F71]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F2937]">
                {stats.studyMaterialsCount}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">PDFs, notes & resources</p>
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Latest Recorded Classes */}
            <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Recent Recorded Classes
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab("recorded")}
                >
                  View All
                </Button>
              </div>
              {classroom.recordedClasses.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAF9] p-6 text-center text-sm text-[#6B7280]">
                  No recorded classes have been published for this course yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {classroom.recordedClasses.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge className="bg-[#EEF3EE] text-[#4B6B50] hover:bg-[#EEF3EE]">
                            {item.topic || "Recorded Classes"}
                          </Badge>
                          <span className="text-xs text-[#6B7280]">
                            {formatDate(item.recordedAt)}
                          </span>
                          {item.duration && (
                            <span className="text-xs text-[#6B7280]">• {item.duration}</span>
                          )}
                        </div>
                        <p className="truncate font-medium text-[#1F2937]">{item.title}</p>
                        {item.description && (
                          <p className="line-clamp-1 text-xs text-[#6B7280]">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <Button
                        size="sm"
                        onClick={() => openRecordedClass(item)}
                        className="shrink-0 bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                      >
                        <PlayCircle className="h-4 w-4" />
                        Watch
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Latest Announcements & Active Notices */}
            <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Latest Updates
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab("announcements")}
                >
                  Updates
                </Button>
              </div>
              {announcements.length === 0 && classroom.notices.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAF9] p-6 text-center text-sm text-[#6B7280]">
                  No course updates posted yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {announcements.slice(0, 2).map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 ${
                        item.isImportant
                          ? "border-[#6B8F71] bg-[#EEF3EE]/60"
                          : "border-[#E5E7EB] bg-[#F9FAF9]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4B6B50]">
                          {item.isImportant ? "Important Announcement" : "Announcement"}
                        </span>
                        {item.isUnread && (
                          <span className="h-2 w-2 rounded-full bg-[#6B8F71]" />
                        )}
                      </div>
                      <p className="mt-1 font-medium text-[#1F2937]">{item.title}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-[#6B7280]">
                        {item.description}
                      </p>
                    </div>
                  ))}
                  {classroom.notices
                    .filter((n) => !n.isExpired)
                    .slice(0, 2)
                    .map((notice) => (
                      <div
                        key={notice.id}
                        className="rounded-xl border border-[#E5E7EB] bg-white p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                            Active Notice
                          </span>
                          {notice.expiresAt && (
                            <span className="text-[11px] text-[#6B7280]">
                              Ends {formatDate(notice.expiresAt)}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-medium text-[#1F2937]">{notice.title}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          {course.description && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <h2 className="text-base font-semibold text-[#1F2937]">About This Course</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#4B5563]">
                {course.description}
              </p>
            </div>
          )}
        </TabsContent>

        {/* 2. RECORDED CLASSES */}
        <TabsContent value="recorded" className="space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <Input
                value={classSearch}
                onChange={(e) => setClassSearch(e.target.value)}
                placeholder="Search recorded classes by title or topic..."
                className="pl-9"
              />
            </div>
            <select
              value={classTopicFilter}
              onChange={(e) => setClassTopicFilter(e.target.value)}
              aria-label="Filter by topic"
              className="h-10 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm text-[#1F2937]"
            >
              <option value="all">All Topics</option>
              {classTopics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
            <select
              value={classSort}
              onChange={(e) =>
                setClassSort(e.target.value as "newest" | "oldest" | "order")
              }
              aria-label="Sort recorded classes"
              className="h-10 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm text-[#1F2937]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="order">Course Order</option>
            </select>
          </div>

          {filteredClasses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
              <Film className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
              <h3 className="text-base font-semibold text-[#1F2937]">
                No Recorded Classes Found
              </h3>
              <p className="mt-1 text-sm text-[#6B7280]">
                Try adjusting your search or check back once the instructor uploads new
                recordings.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Video Player Panel */}
              <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 lg:col-span-2">
                {activeRecordedClass ? (
                  <>
                    <ClassroomVideoPlayer
                      videoUrl={activeRecordedClass.videoUrl}
                      videoProvider={activeRecordedClass.videoProvider}
                      thumbnail={activeRecordedClass.thumbnail}
                      title={activeRecordedClass.title}
                    />
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className="bg-[#EEF3EE] text-[#4B6B50] hover:bg-[#EEF3EE]">
                          {activeRecordedClass.topic || "Recorded Classes"}
                        </Badge>
                        {activeRecordedClass.duration && (
                          <Badge variant="outline">{activeRecordedClass.duration}</Badge>
                        )}
                        <span className="text-xs text-[#6B7280]">
                          Recorded {formatDate(activeRecordedClass.recordedAt)}
                        </span>
                      </div>
                      <h2 className="text-xl font-bold text-[#1F2937]">
                        {activeRecordedClass.title}
                      </h2>
                      {activeRecordedClass.description && (
                        <p className="whitespace-pre-line text-sm leading-relaxed text-[#4B5563]">
                          {activeRecordedClass.description}
                        </p>
                      )}
                    </div>
                  </>
                ) : null}
              </div>

              {/* Playlist */}
              <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
                <h3 className="text-sm font-semibold text-[#1F2937]">
                  Class Recordings ({filteredClasses.length})
                </h3>
                <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
                  {filteredClasses.map((item) => {
                    const isSelected = activeRecordedClass?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedClassId(item.id)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-[#6B8F71] bg-[#EEF3EE]"
                            : "border-[#E5E7EB] bg-[#F9FAF9] hover:border-[#6B8F71]/60"
                        }`}
                      >
                        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                          {item.thumbnail ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.thumbnail}
                              alt={item.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#EEF3EE] text-[#4B6B50]">
                              <PlayCircle className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-medium text-[#1F2937]">
                            {item.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#6B7280]">
                            <span>{item.topic || "Recorded Classes"}</span>
                            {item.duration && <span>• {item.duration}</span>}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#6B7280]">
                            {formatDate(item.recordedAt)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        {/* 3. ANNOUNCEMENTS */}
        <TabsContent value="announcements" className="space-y-4">
          {announcements.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
              <Megaphone className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
              <h3 className="text-base font-semibold text-[#1F2937]">
                No Course Announcements Yet
              </h3>
              <p className="mt-1 text-sm text-[#6B7280]">
                Important updates from your instructor will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {announcements.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                    item.isImportant
                      ? "border-[#6B8F71] ring-1 ring-[#6B8F71]/25"
                      : "border-[#E5E7EB]"
                  }`}
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.isImportant && (
                          <Badge className="bg-[#6B8F71] text-white hover:bg-[#6B8F71]">
                            Important
                          </Badge>
                        )}
                        {item.isUnread ? (
                          <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                            Unread
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[#6B7280]">
                            <CheckCircle2 className="mr-1 h-3 w-3 text-[#6B8F71]" />
                            Read
                          </Badge>
                        )}
                        <span className="text-xs text-[#6B7280]">
                          Published {formatDate(item.publishDate)}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#1F2937]">{item.title}</h3>
                      {item.author?.name && (
                        <p className="text-xs text-[#6B7280]">
                          Posted by {item.author.name}
                          {item.author.role ? ` (${item.author.role})` : ""}
                        </p>
                      )}
                    </div>
                    {item.isUnread && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={markingPostId === item.id}
                        onClick={() => void handleMarkAsRead(item)}
                      >
                        <CheckCircle2 className="h-4 w-4 text-[#6B8F71]" />
                        {markingPostId === item.id ? "Marking..." : "Mark as Read"}
                      </Button>
                    )}
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#374151]">
                    {item.description}
                  </p>
                  {item.attachment?.url && (
                    <div className="mt-4">
                      <a
                        href={item.attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAF9] px-3 py-2 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]"
                      >
                        <FileText className="h-4 w-4 text-[#6B8F71]" />
                        {item.attachment.title || "View Attachment"}
                        <ExternalLink className="h-3.5 w-3.5 text-[#6B7280]" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* 4. NOTICES */}
        <TabsContent value="notices" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-sm text-[#4B5563]">
              Showing {filteredNotices.length} of {classroom.notices.length} notices
            </p>
            <div className="flex items-center gap-2">
              {(["all", "active", "expired"] as const).map((mode) => (
                <Button
                  key={mode}
                  size="sm"
                  variant={noticeFilter === mode ? "default" : "outline"}
                  onClick={() => setNoticeFilter(mode)}
                  className={
                    noticeFilter === mode
                      ? "bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                      : ""
                  }
                >
                  {mode === "all"
                    ? "All Notices"
                    : mode === "active"
                      ? "Active Only"
                      : "Expired"}
                </Button>
              ))}
            </div>
          </div>

          {filteredNotices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
              <Bell className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
              <h3 className="text-base font-semibold text-[#1F2937]">No Notices Found</h3>
              <p className="mt-1 text-sm text-[#6B7280]">
                There are no notices matching the selected filter.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredNotices.map((notice) => (
                <div
                  key={notice.id}
                  className={`rounded-2xl border p-5 ${
                    notice.isExpired
                      ? "border-[#E5E7EB] bg-[#F9FAF9] opacity-80"
                      : "border-[#E5E7EB] bg-white shadow-sm"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {notice.isExpired ? (
                        <Badge variant="secondary" className="bg-gray-200 text-gray-700">
                          Expired
                        </Badge>
                      ) : (
                        <Badge className="bg-[#EEF3EE] text-[#4B6B50] hover:bg-[#EEF3EE]">
                          Active Notice
                        </Badge>
                      )}
                      {notice.isImportant && !notice.isExpired && (
                        <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                          Priority
                        </Badge>
                      )}
                      <span className="text-xs text-[#6B7280]">
                        Posted {formatDate(notice.publishDate)}
                      </span>
                    </div>
                    {notice.expiresAt && (
                      <span className="text-xs font-medium text-[#6B7280]">
                        {notice.isExpired ? "Expired on " : "Valid until "}
                        {formatDate(notice.expiresAt)}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-[#1F2937]">
                    {notice.title}
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#374151]">
                    {notice.description}
                  </p>
                  {notice.attachment?.url && (
                    <div className="mt-4">
                      <a
                        href={notice.attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#1F2937] hover:border-[#6B8F71]"
                      >
                        <Download className="h-4 w-4 text-[#6B8F71]" />
                        {notice.attachment.title || "Download Notice Attachment"}
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* 5. STUDY MATERIALS */}
        <TabsContent value="materials" className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <Input
                value={materialSearch}
                onChange={(e) => setMaterialSearch(e.target.value)}
                placeholder="Search study materials, notes, PDFs..."
                className="pl-9"
              />
            </div>
            <select
              value={materialTopicFilter}
              onChange={(e) => setMaterialTopicFilter(e.target.value)}
              aria-label="Filter study materials by topic"
              className="h-10 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm text-[#1F2937]"
            >
              <option value="all">All Topics</option>
              {materialTopics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </div>

          {filteredMaterials.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
              <FolderOpen className="mx-auto mb-3 h-10 w-10 text-[#6B8F71]" />
              <h3 className="text-base font-semibold text-[#1F2937]">
                No Study Materials Available
              </h3>
              <p className="mt-1 text-sm text-[#6B7280]">
                Downloadable PDFs, slides, and notes will appear here when published.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredMaterials.map((item: ClassroomStudyMaterial) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge className="bg-[#EEF3EE] uppercase text-[#4B6B50] hover:bg-[#EEF3EE]">
                        {item.fileType || "Resource"}
                      </Badge>
                      <span className="text-xs text-[#6B7280]">
                        {item.topic || "General"} • {formatBytes(item.fileSize)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#1F2937]">{item.title}</h3>
                    {item.description && (
                      <p className="text-sm text-[#4B5563]">{item.description}</p>
                    )}
                    <p className="text-xs text-[#6B7280]">
                      Added {formatDate(item.createdAt)}
                      {item.uploadedBy?.name ? ` by ${item.uploadedBy.name}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-3">
                    <Button asChild size="sm" variant="outline">
                      <a href={item.fileUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4" />
                        View
                      </a>
                    </Button>
                    <Button
                      asChild
                      size="sm"
                      className="bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                    >
                      <a href={item.fileUrl} download target="_blank" rel="noopener noreferrer">
                        <Download className="h-4 w-4" />
                        Download
                      </a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* 6. DISCUSSIONS & Q&A */}
        <TabsContent value="discussions">
          <ClassroomDiscussionsPanel courseId={courseId} role="student" />
        </TabsContent>

        {/* 7. ASSIGNMENTS */}
        <TabsContent value="assignments">
          <ClassroomAssignmentsPanel courseId={courseId} role="student" />
        </TabsContent>

        {/* 8. QUIZZES */}
        <TabsContent value="quizzes">
          <ClassroomQuizzesPanel courseId={courseId} role="student" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
