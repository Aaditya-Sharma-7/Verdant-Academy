"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  FileText,
  ImagePlus,
  Loader2,
  Lock,
  Plus,
  Save,
  Send,
  Trash2,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useInstructor } from "@/providers/InstructorProvider";
import { CATEGORIES } from "@/data/categories";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/currency";
import type {
  CourseFaq,
  CourseLevel,
  CourseProject,
  CourseStatus,
  CourseTechItem,
  CurriculumSection,
  InstructorCourseRecord,
} from "@/types";

interface CourseBuilderFormProps {
  existingCourse?: InstructorCourseRecord;
}

const STEPS = [
  { id: 1, title: "Basic Information" },
  { id: 2, title: "Course Media" },
  { id: 3, title: "Pricing" },
  { id: 4, title: "Curriculum" },
  { id: 5, title: "Requirements & Outcomes" },
  { id: 6, title: "Review & Publish" },
];

const THUMBNAIL_PRESETS = [
  "/courses/modern-nextjs-fullstack-architecture.svg",
  "/courses/ui-ux-design-systems-figma.svg",
  "/courses/typescript-design-patterns-production.svg",
  "/courses/applied-ai-engineering-llm-workflows.svg",
];

const LANGUAGE_OPTIONS = [
  "English",
  "Hindi",
  "Hinglish",
  "Spanish",
  "French",
  "German",
  "Japanese",
  "Other",
];

export function CourseBuilderForm({ existingCourse }: CourseBuilderFormProps) {
  const router = useRouter();
  const { saveCourse } = useInstructor();
  const [step, setStep] = useState(1);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);

  // Step 1: Basic Information (starts empty for new course)
  const [title, setTitle] = useState(existingCourse?.title ?? "");
  const [subtitle, setSubtitle] = useState(existingCourse?.subtitle ?? "");
  const [description, setDescription] = useState(existingCourse?.description ?? "");
  const [categorySlug, setCategorySlug] = useState(existingCourse?.categorySlug ?? "");
  const [subcategory, setSubcategory] = useState(existingCourse?.subcategory ?? "");
  const [level, setLevel] = useState<CourseLevel | "">(existingCourse?.level ?? "");
  const [language, setLanguage] = useState(existingCourse?.language ?? "");

  // Step 2: Course Media
  const [thumbnail, setThumbnail] = useState(existingCourse?.thumbnail ?? "");
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [previewVideoLabel, setPreviewVideoLabel] = useState(
    existingCourse?.previewVideoLabel ?? ""
  );

  // Step 3: Pricing
  const [isFree, setIsFree] = useState(existingCourse?.isFree ?? false);
  const [price, setPrice] = useState(
    existingCourse ? String(existingCourse.price) : ""
  );
  const [discountPrice, setDiscountPrice] = useState(
    existingCourse ? String(existingCourse.discountPrice) : ""
  );

  // Step 4: Curriculum
  const [curriculum, setCurriculum] = useState<CurriculumSection[]>(
    existingCourse?.curriculum ?? [
      {
        id: "sec-1",
        title: "Module 1: Getting Started",
        lessons: [
          {
            id: "les-1-1",
            title: "Course Overview & Objectives",
            duration: "08:30",
            durationMinutes: 9,
            isFreePreview: true,
            description: "Introduction to projects, prerequisites, and learning roadmap.",
          },
        ],
      },
    ]
  );
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [lessonDrafts, setLessonDrafts] = useState<
    Record<
      string,
      { title: string; duration: string; description: string; isFreePreview: boolean }
    >
  >({});

  // Step 5: Requirements & Outcomes
  const [learningOutcomes, setLearningOutcomes] = useState<string[]>(
    existingCourse?.learningOutcomes ?? [
      "Master end-to-end concepts and build real-world portfolio projects",
    ]
  );
  const [outcomeInput, setOutcomeInput] = useState("");
  const [requirements, setRequirements] = useState<string[]>(
    existingCourse?.requirements ?? [
      "Basic understanding of fundamentals and a motivated mindset",
    ]
  );
  const [reqInput, setReqInput] = useState("");
  const [targetAudience, setTargetAudience] = useState(
    existingCourse?.targetAudience ??
      "Developers, creators, and students seeking structured, practical workflows."
  );
  const [longDescriptionText, setLongDescriptionText] = useState(
    Array.isArray(existingCourse?.longDescription)
      ? existingCourse.longDescription.join("\n\n")
      : ""
  );
  const [durationHours, setDurationHours] = useState(
    existingCourse?.durationHours ? String(existingCourse.durationHours) : ""
  );
  const [durationLabel, setDurationLabel] = useState(
    existingCourse?.durationLabel ?? ""
  );
  const [techStack, setTechStack] = useState<CourseTechItem[]>(
    Array.isArray(existingCourse?.techStack)
      ? existingCourse.techStack.map((t) =>
          typeof t === "string" ? { name: t } : t
        )
      : []
  );
  const [techNameInput, setTechNameInput] = useState("");
  const [techRoleInput, setTechRoleInput] = useState("");
  const [projects, setProjects] = useState<CourseProject[]>(
    Array.isArray(existingCourse?.projects) ? existingCourse.projects : []
  );
  const [projectTitleInput, setProjectTitleInput] = useState("");
  const [projectDescInput, setProjectDescInput] = useState("");
  const [faqs, setFaqs] = useState<CourseFaq[]>(
    Array.isArray(existingCourse?.faqs) ? existingCourse.faqs : []
  );
  const [faqQuestionInput, setFaqQuestionInput] = useState("");
  const [faqAnswerInput, setFaqAnswerInput] = useState("");

  const selectedCategory = CATEGORIES.find((c) => c.slug === categorySlug);

  // ==========================================
  // Step Validation Helpers
  // ==========================================
  const validateStep1 = (showToast = true): boolean => {
    if (!title.trim() || title.trim().length < 5) {
      if (showToast) toast.error("Course title must be at least 5 characters long.");
      return false;
    }
    if (!subtitle.trim()) {
      if (showToast) toast.error("Please enter a course subtitle.");
      return false;
    }
    if (!description.trim() || description.trim().length < 10) {
      if (showToast) toast.error("Description must be at least 10 characters long.");
      return false;
    }
    if (!categorySlug) {
      if (showToast) toast.error("Please select a Category.");
      return false;
    }
    if (!level) {
      if (showToast) toast.error("Please select a Course Level.");
      return false;
    }
    if (!language.trim()) {
      if (showToast) toast.error("Please select a Language.");
      return false;
    }
    return true;
  };

  const validateStep2 = (showToast = true): boolean => {
    if (!thumbnail.trim()) {
      if (showToast)
        toast.error("Please upload a Course Thumbnail or pick one of the preset artworks.");
      return false;
    }
    return true;
  };

  const validateStep3 = (showToast = true): boolean => {
    if (isFree) return true;

    if (!price || price.trim() === "") {
      if (showToast)
        toast.error("Please enter the course price, or check 'Make this a Free Course'.");
      return false;
    }
    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      if (showToast) toast.error("Price must be a valid number greater than 0.");
      return false;
    }
    if (discountPrice.trim() !== "") {
      const numDiscount = Number(discountPrice);
      if (isNaN(numDiscount) || numDiscount < 0) {
        if (showToast) toast.error("Discount price must be a valid number.");
        return false;
      }
      if (numDiscount > numPrice) {
        if (showToast) toast.error("Discount price cannot be higher than original price.");
        return false;
      }
    }
    return true;
  };

  const validateStep4 = (showToast = true): boolean => {
    if (curriculum.length === 0) {
      if (showToast) toast.error("Please add at least one section in the curriculum.");
      return false;
    }
    const emptySec = curriculum.find((sec) => sec.lessons.length === 0);
    if (emptySec) {
      if (showToast)
        toast.error(`Section '${emptySec.title}' must contain at least one lesson.`);
      return false;
    }
    return true;
  };

  const validateStep5 = (showToast = true): boolean => {
    if (learningOutcomes.length === 0) {
      if (showToast) toast.error("Please add at least one learning outcome.");
      return false;
    }
    return true;
  };

  // Checks whether the user has unlocked the prerequisites for a specific step
  const canNavigateTo = (targetStep: number): boolean => {
    if (targetStep <= step) return true;
    if (targetStep >= 2 && !validateStep1(false)) return false;
    if (targetStep >= 3 && !validateStep2(false)) return false;
    if (targetStep >= 4 && !validateStep3(false)) return false;
    if (targetStep >= 5 && !validateStep4(false)) return false;
    if (targetStep >= 6 && !validateStep5(false)) return false;
    return true;
  };

  // Header stepper click handler
  const handleStepClick = (targetStep: number) => {
    if (targetStep === step) return;
    if (targetStep < step) {
      setStep(targetStep);
      return;
    }

    if (targetStep >= 2 && !validateStep1(true)) {
      setStep(1);
      return;
    }
    if (targetStep >= 3 && !validateStep2(true)) {
      setStep(2);
      return;
    }
    if (targetStep >= 4 && !validateStep3(true)) {
      setStep(3);
      return;
    }
    if (targetStep >= 5 && !validateStep4(true)) {
      setStep(4);
      return;
    }
    if (targetStep >= 6 && !validateStep5(true)) {
      setStep(5);
      return;
    }

    setStep(targetStep);
  };

  // Next Step button handler
  const handleNextStep = () => {
    if (step === 1) {
      if (!validateStep1(true)) return;
      setStep(2);
    } else if (step === 2) {
      if (!validateStep2(true)) return;
      setStep(3);
    } else if (step === 3) {
      if (!validateStep3(true)) return;
      setStep(4);
    } else if (step === 4) {
      if (!validateStep4(true)) return;
      setStep(5);
    } else if (step === 5) {
      if (!validateStep5(true)) return;
      setStep(6);
    }
  };

  // Upload thumbnail directly to Cloudinary via backend API
  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size cannot exceed 10MB limit.");
      return;
    }

    try {
      setIsUploadingThumbnail(true);
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/v1/uploads/image", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (res.ok) {
        const json = await res.json();
        const secureUrl = json?.data?.secureUrl || json?.data?.url;
        if (secureUrl) {
          setThumbnail(secureUrl);
          toast.success("Thumbnail uploaded to Cloudinary successfully!");
          return;
        }
      }
    } catch (err) {
      console.warn("Backend upload failed, using local preview:", err);
    } finally {
      setIsUploadingThumbnail(false);
    }

    // Fallback: Local preview if offline
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setThumbnail(reader.result);
        toast.success(`Loaded preview for ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddSection = () => {
    const trimmed = newSectionTitle.trim();
    if (!trimmed) {
      toast.error("Enter a section title first.");
      return;
    }
    setCurriculum((prev) => [
      ...prev,
      { id: `sec-${Date.now()}`, title: trimmed, lessons: [] },
    ]);
    setNewSectionTitle("");
  };

  const handleSectionTitleEdit = (secId: string, nextTitle: string) => {
    setCurriculum((prev) =>
      prev.map((s) => (s.id === secId ? { ...s, title: nextTitle } : s))
    );
  };

  const handleDeleteSection = (secId: string) => {
    setCurriculum((prev) => prev.filter((s) => s.id !== secId));
  };

  const handleAddLesson = (secId: string) => {
    const draft = lessonDrafts[secId] ?? {
      title: "",
      duration: "12:00",
      description: "",
      isFreePreview: false,
    };
    if (!draft.title.trim()) {
      toast.error("Please enter a lesson title.");
      return;
    }
    setCurriculum((prev) =>
      prev.map((sec) => {
        if (sec.id !== secId) return sec;
        return {
          ...sec,
          lessons: [
            ...sec.lessons,
            {
              id: `les-${Date.now()}`,
              title: draft.title.trim(),
              duration: draft.duration.trim() || "10:00",
              durationMinutes: 10,
              isFreePreview: draft.isFreePreview,
              description: draft.description.trim(),
            },
          ],
        };
      })
    );
    setLessonDrafts((p) => ({
      ...p,
      [secId]: {
        title: "",
        duration: "12:00",
        description: "",
        isFreePreview: false,
      },
    }));
  };

  const handleMoveLesson = (
    secId: string,
    lessonIdx: number,
    direction: -1 | 1
  ) => {
    setCurriculum((prev) =>
      prev.map((sec) => {
        if (sec.id !== secId) return sec;
        const target = lessonIdx + direction;
        if (target < 0 || target >= sec.lessons.length) return sec;
        const copy = [...sec.lessons];
        const [item] = copy.splice(lessonIdx, 1);
        copy.splice(target, 0, item);
        return { ...sec, lessons: copy };
      })
    );
  };

  const handleDeleteLesson = (secId: string, lessonId: string) => {
    setCurriculum((prev) =>
      prev.map((sec) =>
        sec.id === secId
          ? { ...sec, lessons: sec.lessons.filter((l) => l.id !== lessonId) }
          : sec
      )
    );
  };

  const handlePublishOrDraft = async (status: CourseStatus) => {
    if (isSubmittingForm) return;

    if (!validateStep1(true)) {
      setStep(1);
      return;
    }
    if (!validateStep2(true)) {
      setStep(2);
      return;
    }
    if (!validateStep3(true)) {
      setStep(3);
      return;
    }
    if (!validateStep4(true)) {
      setStep(4);
      return;
    }
    if (!validateStep5(true)) {
      setStep(5);
      return;
    }

    const parsedPrice = isFree ? 0 : Math.max(0, Number(price) || 0);
    const parsedDiscount = isFree
      ? 0
      : Math.max(0, Number(discountPrice) || parsedPrice);

    const parsedLongDescription = longDescriptionText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const parsedDurationHours = Math.max(0, Number(durationHours) || 0);
    const parsedDurationLabel =
      durationLabel.trim() ||
      (parsedDurationHours > 0 ? `${parsedDurationHours} hours` : "");

    try {
      setIsSubmittingForm(true);
      await saveCourse(
        {
          title: title.trim(),
          subtitle: subtitle.trim(),
          description: description.trim(),
          longDescription: parsedLongDescription,
          durationHours: parsedDurationHours,
          durationLabel: parsedDurationLabel,
          categorySlug: selectedCategory?.slug || categorySlug,
          categoryName: selectedCategory?.name || "General",
          subcategory: subcategory.trim() || selectedCategory?.name || "General",
          level: (level || "Beginner") as CourseLevel,
          language: language.trim() || "English",
          thumbnail,
          previewVideoLabel,
          isFree,
          price: parsedPrice,
          discountPrice: parsedDiscount,
          curriculum,
          learningOutcomes,
          requirements,
          targetAudience,
          techStack,
          projects,
          faqs,
          plannedModules: existingCourse?.plannedModules ?? [],
        },
        status,
        existingCourse?.id
      );
      router.push("/instructor/courses");
    } catch (err: unknown) {
      console.error("Course save error:", err);
    } finally {
      setIsSubmittingForm(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge className="mb-2">
            {existingCourse ? "Edit Course" : "New Course Builder"}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            {existingCourse ? existingCourse.title : "Create a New Course"}
          </h1>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => router.push("/instructor/courses")}
        >
          Cancel &amp; Back
        </Button>
      </div>

      {/* Stepper Header Navigation */}
      <nav
        aria-label="Course builder steps"
        className="grid grid-cols-2 gap-2 rounded-[12px] border border-[#E5E7EB] bg-white p-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {STEPS.map((s) => {
          const isCurrent = step === s.id;
          const isDone = step > s.id;
          const isAccessible = canNavigateTo(s.id);

          return (
            <button
              key={s.id}
              type="button"
              disabled={!isAccessible}
              onClick={() => handleStepClick(s.id)}
              className={cn(
                "flex items-center gap-2 rounded-[8px] border px-2.5 py-2 text-left text-xs font-medium transition-colors",
                isCurrent
                  ? "border-[#6B8F71] bg-[#EEF3EE] text-[#1F2937]"
                  : isDone
                    ? "border-[#D5E1D7] bg-[#F9FAF9] text-[#3B5941]"
                    : isAccessible
                      ? "border-transparent text-[#6B7280] hover:bg-[#F9FAF9]"
                      : "border-transparent text-[#9CA3AF] opacity-50 cursor-not-allowed"
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                  isCurrent
                    ? "bg-[#6B8F71] text-white"
                    : isDone
                      ? "bg-[#16A34A] text-white"
                      : isAccessible
                        ? "bg-[#F3F4F6] text-[#374151]"
                        : "bg-[#F3F4F6] text-[#9CA3AF]"
                )}
              >
                {isDone ? (
                  <Check className="h-3 w-3" />
                ) : !isAccessible ? (
                  <Lock className="h-2.5 w-2.5" />
                ) : (
                  s.id
                )}
              </span>
              <span className="truncate">{s.title}</span>
            </button>
          );
        })}
      </nav>

      {/* Step Panels */}
      <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
        {/* Step 1: Basic Information */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-[#1F2937]">
              Step 1: Basic Information
            </h2>
            <div className="space-y-2">
              <Label htmlFor="cb-title">Course Title *</Label>
              <Input
                id="cb-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Scalable Next.js App Router Systems"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cb-subtitle">Course Subtitle *</Label>
              <Input
                id="cb-subtitle"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="One-sentence promise of what students will master"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cb-desc">Description *</Label>
              <Textarea
                id="cb-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the curriculum scope, projects, and outcomes..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cb-long-desc">Detailed Overview (Paragraphs)</Label>
              <Textarea
                id="cb-long-desc"
                rows={4}
                value={longDescriptionText}
                onChange={(e) => setLongDescriptionText(e.target.value)}
                placeholder="Write detailed course overview paragraphs (separate paragraphs with a blank line)..."
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="cb-duration-hours">Estimated Duration (Hours)</Label>
                <Input
                  id="cb-duration-hours"
                  type="number"
                  min={0}
                  step="0.5"
                  value={durationHours}
                  onChange={(e) => setDurationHours(e.target.value)}
                  placeholder="e.g. 24"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cb-duration-label">Duration Display Label</Label>
                <Input
                  id="cb-duration-label"
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  placeholder="e.g. 24 hours · Self-paced"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select value={categorySlug} onValueChange={setCategorySlug}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.id} value={c.slug}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cb-subcat">Subcategory</Label>
                <Input
                  id="cb-subcat"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  placeholder="e.g., Frontend Architecture"
                />
              </div>

              <div className="space-y-2">
                <Label>Course Level *</Label>
                <Select
                  value={level}
                  onValueChange={(v) => setLevel(v as CourseLevel)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select course level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Beginner">Beginner</SelectItem>
                    <SelectItem value="Intermediate">Intermediate</SelectItem>
                    <SelectItem value="Advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Language *</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGE_OPTIONS.map((lang) => (
                      <SelectItem key={lang} value={lang}>
                        {lang}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Course Media */}
        {step === 2 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-[#1F2937]">
              Step 2: Course Media
            </h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <Label>Course Thumbnail Preview *</Label>
                <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-2">
                  {thumbnail ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={thumbnail}
                      alt="Course thumbnail preview"
                      className="aspect-video w-full rounded-[8px] object-cover"
                    />
                  ) : (
                    <div className="flex aspect-video w-full flex-col items-center justify-center rounded-[8px] border-2 border-dashed border-[#D5E1D7] bg-white text-center text-[#6B7280]">
                      <ImagePlus className="mb-2 h-8 w-8 text-[#9CA3AF]" />
                      <span className="text-sm font-medium">
                        No thumbnail selected yet
                      </span>
                      <span className="text-xs text-[#9CA3AF]">
                        Upload an image or pick a preset artwork below
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="cb-thumb-file">
                    Upload Thumbnail (Cloudinary Live Integration)
                  </Label>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-[8px] border border-dashed border-[#D5E1D7] bg-[#F9FAF9] p-4 text-sm text-[#374151] hover:bg-[#EEF3EE] transition-colors",
                      isUploadingThumbnail && "pointer-events-none opacity-60"
                    )}
                  >
                    {isUploadingThumbnail ? (
                      <Loader2 className="h-5 w-5 animate-spin text-[#6B8F71]" />
                    ) : (
                      <ImagePlus className="h-5 w-5 text-[#6B8F71]" />
                    )}
                    <span>
                      {isUploadingThumbnail
                        ? "Uploading to Cloudinary..."
                        : "Choose image file (PNG, JPG, WebP)..."}
                    </span>
                    <input
                      id="cb-thumb-file"
                      type="file"
                      accept="image/*"
                      disabled={isUploadingThumbnail}
                      onChange={handleThumbnailUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="space-y-2">
                  <Label>Or Pick a Curated Preset Artwork</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {THUMBNAIL_PRESETS.map((preset, idx) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setThumbnail(preset)}
                        className={cn(
                          "rounded-[8px] border px-3 py-2 text-xs font-medium transition-colors",
                          thumbnail === preset
                            ? "border-[#6B8F71] bg-[#EEF3EE] text-[#1F2937]"
                            : "border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-[#F9FAF9]"
                        )}
                      >
                        Preset Artwork #{idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Label htmlFor="cb-video">Preview Video Title / Reference</Label>
                  <div className="relative">
                    <Video className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B8F71]" />
                    <Input
                      id="cb-video"
                      value={previewVideoLabel}
                      onChange={(e) => setPreviewVideoLabel(e.target.value)}
                      placeholder="e.g. course-intro-preview.mp4"
                      className="pl-9"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Pricing */}
        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-[#1F2937]">
              Step 3: Pricing
            </h2>

            <label className="flex cursor-pointer items-center gap-3 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4">
              <Checkbox
                checked={isFree}
                onCheckedChange={(checked) => setIsFree(Boolean(checked))}
              />
              <div>
                <p className="text-sm font-semibold text-[#1F2937]">
                  Make this a Free Course
                </p>
                <p className="text-xs text-[#6B7280]">
                  Learners can enroll immediately without checkout charges.
                </p>
              </div>
            </label>

            {!isFree && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="cb-price">Original Course Price (INR ₹) *</Label>
                    <Input
                      id="cb-price"
                      type="number"
                      min={1}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="e.g. 1499"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cb-discount">
                      Promotional / Discount Price (INR ₹)
                    </Label>
                    <Input
                      id="cb-discount"
                      type="number"
                      min={0}
                      value={discountPrice}
                      onChange={(e) => setDiscountPrice(e.target.value)}
                      placeholder="e.g. 999 (Optional)"
                    />
                  </div>
                </div>
                <p className="text-xs text-[#6B7280]">
                  Enter all prices in INR (₹) as the platform base currency. Learners outside India automatically see the converted USD ($) price.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Curriculum */}
        {step === 4 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-[#1F2937]">
              Step 4: Curriculum Builder
            </h2>

            {/* Add Section */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={newSectionTitle}
                onChange={(e) => setNewSectionTitle(e.target.value)}
                placeholder="New section title (e.g., Module 2: State Patterns)"
                aria-label="New section title"
              />
              <Button type="button" onClick={handleAddSection}>
                <Plus className="h-4 w-4" />
                Add Section
              </Button>
            </div>

            <div className="space-y-5">
              {curriculum.map((sec, sIdx) => {
                const draft = lessonDrafts[sec.id] ?? {
                  title: "",
                  duration: "12:00",
                  description: "",
                  isFreePreview: false,
                };

                return (
                  <div
                    key={sec.id}
                    className="rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-4 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-1 items-center gap-2 min-w-[200px]">
                        <Badge>Section {sIdx + 1}</Badge>
                        <Input
                          value={sec.title}
                          onChange={(e) =>
                            handleSectionTitleEdit(sec.id, e.target.value)
                          }
                          aria-label={`Edit title for section ${sIdx + 1}`}
                          className="bg-white h-9 font-semibold"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteSection(sec.id)}
                        className="text-[#DC2626] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete Section
                      </Button>
                    </div>

                    {/* Lessons */}
                    <div className="space-y-2">
                      {sec.lessons.map((lesson, lIdx) => (
                        <div
                          key={lesson.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-[#1F2937]">
                                {lIdx + 1}. {lesson.title}
                              </span>
                              <span className="text-xs text-[#6B7280]">
                                ({lesson.duration})
                              </span>
                              {lesson.isFreePreview && (
                                <Badge>Free Preview</Badge>
                              )}
                            </div>
                            <p className="text-xs text-[#6B7280]">
                              {lesson.description}
                            </p>
                          </div>

                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={lIdx === 0}
                              aria-label="Move lesson up"
                              onClick={() => handleMoveLesson(sec.id, lIdx, -1)}
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={lIdx === sec.lessons.length - 1}
                              aria-label="Move lesson down"
                              onClick={() => handleMoveLesson(sec.id, lIdx, 1)}
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              aria-label="Delete lesson"
                              onClick={() =>
                                handleDeleteLesson(sec.id, lesson.id)
                              }
                              className="text-[#DC2626] hover:bg-[#FEF2F2]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Add Lesson Form */}
                    <div className="rounded-[8px] border border-dashed border-[#D5E1D7] bg-white p-3.5 space-y-3">
                      <p className="text-xs font-semibold text-[#374151]">
                        Add Lesson to {sec.title}
                      </p>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <Input
                          value={draft.title}
                          onChange={(e) =>
                            setLessonDrafts((p) => ({
                              ...p,
                              [sec.id]: { ...draft, title: e.target.value },
                            }))
                          }
                          placeholder="Lesson title"
                          className="sm:col-span-2"
                        />
                        <Input
                          value={draft.duration}
                          onChange={(e) =>
                            setLessonDrafts((p) => ({
                              ...p,
                              [sec.id]: { ...draft, duration: e.target.value },
                            }))
                          }
                          placeholder="15:00"
                        />
                      </div>
                      <Input
                        value={draft.description}
                        onChange={(e) =>
                          setLessonDrafts((p) => ({
                            ...p,
                            [sec.id]: { ...draft, description: e.target.value },
                          }))
                        }
                        placeholder="Short lesson description + resource summary"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#374151]">
                          <Checkbox
                            checked={draft.isFreePreview}
                            onCheckedChange={(checked) =>
                              setLessonDrafts((p) => ({
                                ...p,
                                [sec.id]: {
                                  ...draft,
                                  isFreePreview: Boolean(checked),
                                },
                              }))
                            }
                          />
                          Mark as Free Preview
                        </label>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleAddLesson(sec.id)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Lesson
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 5: Requirements & Outcomes */}
        {step === 5 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-[#1F2937]">
              Step 5: Requirements &amp; Outcomes
            </h2>

            {/* Learning Outcomes */}
            <div className="space-y-3">
              <Label>Learning Outcomes (What students will achieve) *</Label>
              <div className="flex gap-2">
                <Input
                  value={outcomeInput}
                  onChange={(e) => setOutcomeInput(e.target.value)}
                  placeholder="Add a concrete skill or project outcome..."
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!outcomeInput.trim()) return;
                    setLearningOutcomes((p) => [...p, outcomeInput.trim()]);
                    setOutcomeInput("");
                  }}
                >
                  Add
                </Button>
              </div>
              <ul className="space-y-2">
                {learningOutcomes.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] px-3.5 py-2 text-sm"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setLearningOutcomes((p) =>
                          p.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-xs text-[#DC2626] hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Requirements */}
            <div className="space-y-3">
              <Label>Prerequisites / Requirements</Label>
              <div className="flex gap-2">
                <Input
                  value={reqInput}
                  onChange={(e) => setReqInput(e.target.value)}
                  placeholder="Add a prerequisite..."
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!reqInput.trim()) return;
                    setRequirements((p) => [...p, reqInput.trim()]);
                    setReqInput("");
                  }}
                >
                  Add
                </Button>
              </div>
              <ul className="space-y-2">
                {requirements.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] px-3.5 py-2 text-sm"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setRequirements((p) => p.filter((_, i) => i !== idx))
                      }
                      className="text-xs text-[#DC2626] hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Target Audience */}
            <div className="space-y-2">
              <Label htmlFor="cb-audience">Target Audience</Label>
              <Textarea
                id="cb-audience"
                rows={2}
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
              />
            </div>

            {/* Technology Stack */}
            <div className="space-y-3 border-t border-[#E5E7EB] pt-5">
              <Label>Technology Stack (Optional)</Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Input
                  value={techNameInput}
                  onChange={(e) => setTechNameInput(e.target.value)}
                  placeholder="Tech name (e.g. MongoDB)"
                />
                <Input
                  value={techRoleInput}
                  onChange={(e) => setTechRoleInput(e.target.value)}
                  placeholder="Role (e.g. Database)"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!techNameInput.trim()) return;
                    setTechStack((p) => [
                      ...p,
                      {
                        name: techNameInput.trim(),
                        role: techRoleInput.trim() || undefined,
                      },
                    ]);
                    setTechNameInput("");
                    setTechRoleInput("");
                  }}
                >
                  Add Tech
                </Button>
              </div>
              {techStack.length > 0 && (
                <ul className="space-y-2">
                  {techStack.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] px-3.5 py-2 text-sm"
                    >
                      <span>
                        <strong>{item.name}</strong>
                        {item.role ? ` — ${item.role}` : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setTechStack((p) => p.filter((_, i) => i !== idx))
                        }
                        className="text-xs text-[#DC2626] hover:underline"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Projects */}
            <div className="space-y-3 border-t border-[#E5E7EB] pt-5">
              <Label>Projects Showcase (Optional)</Label>
              <div className="space-y-2">
                <Input
                  value={projectTitleInput}
                  onChange={(e) => setProjectTitleInput(e.target.value)}
                  placeholder="Project title"
                />
                <div className="flex gap-2">
                  <Input
                    value={projectDescInput}
                    onChange={(e) => setProjectDescInput(e.target.value)}
                    placeholder="Short project description"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (!projectTitleInput.trim()) return;
                      setProjects((p) => [
                        ...p,
                        {
                          title: projectTitleInput.trim(),
                          description: projectDescInput.trim(),
                        },
                      ]);
                      setProjectTitleInput("");
                      setProjectDescInput("");
                    }}
                  >
                    Add Project
                  </Button>
                </div>
              </div>
              {projects.length > 0 && (
                <ul className="space-y-2">
                  {projects.map((proj, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] px-3.5 py-2 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#1F2937]">{proj.title}</p>
                        {proj.description && (
                          <p className="text-xs text-[#6B7280]">{proj.description}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setProjects((p) => p.filter((_, i) => i !== idx))
                        }
                        className="text-xs text-[#DC2626] hover:underline"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* FAQs */}
            <div className="space-y-3 border-t border-[#E5E7EB] pt-5">
              <Label>Course FAQs (Optional)</Label>
              <div className="space-y-2">
                <Input
                  value={faqQuestionInput}
                  onChange={(e) => setFaqQuestionInput(e.target.value)}
                  placeholder="FAQ Question"
                />
                <div className="flex gap-2">
                  <Input
                    value={faqAnswerInput}
                    onChange={(e) => setFaqAnswerInput(e.target.value)}
                    placeholder="FAQ Answer"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (!faqQuestionInput.trim() || !faqAnswerInput.trim()) return;
                      setFaqs((p) => [
                        ...p,
                        {
                          question: faqQuestionInput.trim(),
                          answer: faqAnswerInput.trim(),
                        },
                      ]);
                      setFaqQuestionInput("");
                      setFaqAnswerInput("");
                    }}
                  >
                    Add FAQ
                  </Button>
                </div>
              </div>
              {faqs.length > 0 && (
                <ul className="space-y-2">
                  {faqs.map((faq, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] px-3.5 py-2 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#1F2937]">{faq.question}</p>
                        <p className="text-xs text-[#6B7280]">{faq.answer}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFaqs((p) => p.filter((_, i) => i !== idx))
                        }
                        className="text-xs text-[#DC2626] hover:underline"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Step 6: Review & Publish */}
        {step === 6 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-[#1F2937]">
              Step 6: Review &amp; Publish
            </h2>

            <div className="grid grid-cols-1 gap-6 rounded-[12px] border border-[#D5E1D7] bg-[#F9FAF9] p-5 md:grid-cols-12">
              <div className="md:col-span-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg"}
                  alt={title || "Course preview"}
                  className="aspect-video w-full rounded-[8px] border border-[#E5E7EB] object-cover"
                />
              </div>
              <div className="space-y-2.5 md:col-span-7">
                <div className="flex flex-wrap gap-2">
                  <Badge>{selectedCategory?.name || "General"}</Badge>
                  <Badge variant="secondary">{level || "Beginner"}</Badge>
                  <Badge variant="outline">{language || "English"}</Badge>
                </div>
                <h3 className="text-xl font-bold text-[#1F2937]">
                  {title || "Untitled Course"}
                </h3>
                <p className="text-sm text-[#374151]">
                  {subtitle || "No subtitle provided yet."}
                </p>
                <p className="text-xs text-[#6B7280]">{description}</p>
                <div className="flex flex-wrap items-center gap-4 pt-2 text-sm font-semibold text-[#1F2937]">
                  <span>
                    {isFree
                      ? "Free"
                      : formatINR(Number(discountPrice) || Number(price) || 0, {
                          freeLabel: "Free",
                        })}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-normal text-[#6B7280]">
                    <FileText className="h-3.5 w-3.5 text-[#6B8F71]" />
                    {curriculum.length} sections ·{" "}
                    {curriculum.reduce((s, sec) => s + sec.lessons.length, 0)}{" "}
                    lessons
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={isSubmittingForm}
                onClick={() => handlePublishOrDraft("Draft")}
              >
                {isSubmittingForm ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save as Draft
              </Button>
              <Button
                type="button"
                size="lg"
                disabled={isSubmittingForm}
                onClick={() => handlePublishOrDraft("Pending Approval")}
              >
                {isSubmittingForm ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Submit for Approval
              </Button>
            </div>
          </div>
        )}

        {/* Step Navigation Footer */}
        <div className="mt-8 flex items-center justify-between border-t border-[#E5E7EB] pt-5">
          <Button
            type="button"
            variant="outline"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous Step
          </Button>
          {step < 6 && (
            <Button
              type="button"
              onClick={handleNextStep}
            >
              Next Step
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
