"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  GraduationCap,
  ImagePlus,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/providers/AuthProvider";
import {
  becomeInstructorSchema,
  type BecomeInstructorFormValues,
} from "@/validations";
import type { InstructorApplicationRecord } from "@/types";

export function BecomeInstructorForm() {
  const { instructorApplications, submitInstructorApplication } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | undefined>(undefined);
  const [submittedApp, setSubmittedApp] =
    useState<InstructorApplicationRecord | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BecomeInstructorFormValues>({
    resolver: zodResolver(becomeInstructorSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      professionalTitle: "",
      experience: "",
      skills: "",
      shortBio: "",
      whyTeach: "",
    },
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setPreviewUrl(null);
    setImageName(undefined);
  };

  const onSubmit = async (values: BecomeInstructorFormValues) => {
    setSubmitting(true);
    try {
      const record = await submitInstructorApplication(values, imageName);
      setSubmittedApp(record);
      reset();
      clearImage();
    } catch {
      // Error handled with toast in AuthProvider
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedApp) {
    return (
      <div className="space-y-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#16A34A]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <Badge variant="success">Application Submitted</Badge>
          <h2 className="text-2xl font-bold text-[#1F2937]">
            Thank You for Applying, {submittedApp.fullName}!
          </h2>
          <p className="text-sm leading-relaxed text-[#6B7280]">
            Your instructor application has been received with status{" "}
            <strong className="text-[#1F2937]">{submittedApp.status}</strong>. Platform administrators will review your application in the Admin Dashboard.
          </p>
        </div>

        <div className="rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-5 space-y-2.5 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#6B7280]">Title</span>
            <span className="font-semibold text-[#1F2937]">
              {submittedApp.professionalTitle}
            </span>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#6B7280]">Experience</span>
            <span className="font-medium text-[#1F2937]">
              {submittedApp.experience}
            </span>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#6B7280]">Skills</span>
            <div className="flex flex-wrap gap-1.5">
              {submittedApp.skills.map((skill) => (
                <Badge key={skill} variant="outline">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={() => setSubmittedApp(null)}
          >
            Submit Another Application
          </Button>
          <Button asChild>
            <Link href="/instructors">Meet Current Instructors</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-5 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8"
      >
        <div>
          <h2 className="text-xl font-bold text-[#1F2937]">
            Instructor Application
          </h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Share your background and teaching focus. No real files or data are uploaded to a server.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="inst-fullName">Full Name</Label>
            <Input
              id="inst-fullName"
              placeholder="Elena Vance"
              aria-invalid={Boolean(errors.fullName)}
              {...register("fullName")}
            />
            {errors.fullName && (
              <p className="text-xs text-[#DC2626]">{errors.fullName.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="inst-email">Email Address</Label>
            <Input
              id="inst-email"
              type="email"
              placeholder="elena@example.com"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-[#DC2626]">{errors.email.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="inst-phone">Phone Number</Label>
            <Input
              id="inst-phone"
              type="tel"
              placeholder="+1 (415) 555-0148"
              aria-invalid={Boolean(errors.phone)}
              {...register("phone")}
            />
            {errors.phone && (
              <p className="text-xs text-[#DC2626]">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="inst-title">Professional Title</Label>
            <Input
              id="inst-title"
              placeholder="Principal Frontend Architect"
              aria-invalid={Boolean(errors.professionalTitle)}
              {...register("professionalTitle")}
            />
            {errors.professionalTitle && (
              <p className="text-xs text-[#DC2626]">
                {errors.professionalTitle.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="inst-experience">Years / Summary of Experience</Label>
            <Input
              id="inst-experience"
              placeholder="8+ years in production product design"
              aria-invalid={Boolean(errors.experience)}
              {...register("experience")}
            />
            {errors.experience && (
              <p className="text-xs text-[#DC2626]">
                {errors.experience.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="inst-skills">Core Skills (comma-separated)</Label>
            <Input
              id="inst-skills"
              placeholder="Next.js, TypeScript, Design Systems"
              aria-invalid={Boolean(errors.skills)}
              {...register("skills")}
            />
            {errors.skills && (
              <p className="text-xs text-[#DC2626]">{errors.skills.message}</p>
            )}
          </div>
        </div>

        {/* Local Profile Image Preview */}
        <div className="space-y-2">
          <Label htmlFor="inst-profile-image">
            Profile Image (Optional local preview)
          </Label>
          <div className="flex flex-wrap items-center gap-4 rounded-[10px] border border-dashed border-[#D5E1D7] bg-[#F9FAF9] p-4">
            {previewUrl ? (
              <div className="relative h-16 w-16 overflow-hidden rounded-full border border-[#D5E1D7] bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Selected profile preview"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#6B8F71]">
                <ImagePlus className="h-6 w-6" />
              </div>
            )}
            <div className="flex-1 min-w-[200px] space-y-1.5">
              <input
                id="inst-profile-image"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="block w-full text-xs text-[#6B7280] file:mr-3 file:rounded-[6px] file:border file:border-[#E5E7EB] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#374151] hover:file:bg-[#EEF3EE]"
              />
              <p className="text-[11px] text-[#6B7280]">
                {imageName
                  ? `Selected locally: ${imageName}`
                  : "Preview renders locally in browser memory only."}
              </p>
            </div>
            {previewUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearImage}
              >
                <X className="h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="inst-shortBio">Short Biography</Label>
          <Textarea
            id="inst-shortBio"
            rows={3}
            placeholder="Introduce your industry background, projects led, and areas of specialty..."
            aria-invalid={Boolean(errors.shortBio)}
            {...register("shortBio")}
          />
          {errors.shortBio && (
            <p className="text-xs text-[#DC2626]">{errors.shortBio.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="inst-whyTeach">Why Do You Want to Teach?</Label>
          <Textarea
            id="inst-whyTeach"
            rows={3}
            placeholder="Describe what course topics you would like to teach and how learners will benefit..."
            aria-invalid={Boolean(errors.whyTeach)}
            {...register("whyTeach")}
          />
          {errors.whyTeach && (
            <p className="text-xs text-[#DC2626]">{errors.whyTeach.message}</p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Submitting Application...
            </>
          ) : (
            <>
              <GraduationCap className="h-4 w-4" />
              Submit Instructor Application
            </>
          )}
        </Button>
      </form>

      {instructorApplications.length > 0 && (
        <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-5 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Your Demo Applications ({instructorApplications.length})
          </p>
          <div className="space-y-2">
            {instructorApplications.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-[#1F2937]">
                    {app.fullName} — {app.professionalTitle}
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    {app.email} · {app.submittedAt}
                  </p>
                </div>
                <Badge>{app.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

