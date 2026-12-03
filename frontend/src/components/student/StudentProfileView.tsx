"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, CheckCircle2, Edit2, GraduationCap, MapPin, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/providers/AuthProvider";
import { useStudent } from "@/providers/StudentProvider";
import { DEFAULT_STUDENT_PROFILE } from "@/data/students";
import {
  studentProfileSchema,
  type StudentProfileFormValues,
} from "@/validations";

export function StudentProfileView() {
  const { user } = useAuth();
  const { profile, updateProfile } = useStudent();
  const [editing, setEditing] = useState(false);

  const effectiveFullName = profile.fullName || user?.name || "";
  const effectiveEmail = profile.email || user?.email || "";
  const effectiveAvatar =
    profile.avatar || user?.avatar || DEFAULT_STUDENT_PROFILE.avatar;
  const isEmailVerified = Boolean(user?.emailVerified);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentProfileFormValues>({
    resolver: zodResolver(studentProfileSchema),
    defaultValues: {
      fullName: effectiveFullName,
      email: effectiveEmail,
      phone: profile.phone || user?.phone || "",
      targetPreparation: profile.targetPreparation || user?.targetPreparation || "",
      location: profile.location || "",
      bio: profile.bio || "",
      website: profile.website || "",
      linkedin: profile.linkedin || "",
      github: profile.github || "",
    },
  });

  // Keep form fields synced when auth user or profile updates
  useEffect(() => {
    if (!editing) {
      reset({
        fullName: profile.fullName || user?.name || "",
        email: profile.email || user?.email || "",
        phone: profile.phone || user?.phone || "",
        targetPreparation: profile.targetPreparation || user?.targetPreparation || "",
        location: profile.location || "",
        bio: profile.bio || "",
        website: profile.website || "",
        linkedin: profile.linkedin || "",
        github: profile.github || "",
      });
    }
  }, [user?.name, user?.email, user?.phone, user?.targetPreparation, profile, editing, reset]);

  const handleStartEdit = () => {
    reset({
      fullName: profile.fullName || user?.name || "",
      email: profile.email || user?.email || "",
      phone: profile.phone || user?.phone || "",
      targetPreparation: profile.targetPreparation || user?.targetPreparation || "",
      location: profile.location || "",
      bio: profile.bio || "",
      website: profile.website || "",
      linkedin: profile.linkedin || "",
      github: profile.github || "",
    });
    setEditing(true);
  };

  const handleCancel = () => {
    reset({
      fullName: effectiveFullName,
      email: effectiveEmail,
      phone: profile.phone || user?.phone || "",
      targetPreparation: profile.targetPreparation || user?.targetPreparation || "",
      location: profile.location || "",
      bio: profile.bio || "",
      website: profile.website || "",
      linkedin: profile.linkedin || "",
      github: profile.github || "",
    });
    setEditing(false);
  };

  const onSubmit = (values: StudentProfileFormValues) => {
    updateProfile({
      fullName: values.fullName,
      email: values.email,
      phone: values.phone ?? "",
      targetPreparation: values.targetPreparation ?? "",
      location: values.location ?? "",
      bio: values.bio ?? "",
      website: values.website ?? "",
      linkedin: values.linkedin ?? "",
      github: values.github ?? "",
    });
    setEditing(false);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateProfile({ avatar: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Manage your learner profile details and public social links.
          </p>
        </div>

        {!editing && (
          <Button type="button" onClick={handleStartEdit}>
            <Edit2 className="h-4 w-4" />
            Edit Profile
          </Button>
        )}
      </div>

      {/* Profile Header Card */}
      <div className="flex flex-col gap-5 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[#D5E1D7] bg-[#EEF3EE]">
            <Image
              src={effectiveAvatar}
              alt={effectiveFullName || "Learner avatar"}
              width={80}
              height={80}
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#1F2937]">
                {effectiveFullName || "Learner"}
              </h2>
              {isEmailVerified && (
                <span
                  title="Verified Account"
                  className="inline-flex items-center text-[#2563EB]"
                >
                  <CheckCircle2 className="h-5 w-5 fill-[#2563EB] text-white" />
                </span>
              )}
            </div>
            <p className="text-sm text-[#6B7280]">{effectiveEmail}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {(profile.targetPreparation || user?.targetPreparation) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3EE] px-2.5 py-0.5 text-xs font-medium text-[#2D5A34]">
                  <GraduationCap className="h-3.5 w-3.5 text-[#4B6B50]" />
                  Preparing for: {profile.targetPreparation || user?.targetPreparation}
                </span>
              )}
              {profile.location && (
                <p className="inline-flex items-center gap-1 text-xs text-[#6B8F71]">
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.location}
                </p>
              )}
            </div>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] px-3.5 py-2 text-xs font-medium text-[#374151] hover:bg-[#EEF3EE]">
          <Camera className="h-4 w-4 text-[#6B8F71]" />
          Change Photo (Local)
          <input
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="sr-only"
          />
        </label>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="prof-name">Full Name</Label>
            <Input
              id="prof-name"
              disabled={!editing}
              {...register("fullName")}
            />
            {errors.fullName && (
              <p className="text-xs text-[#DC2626]">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="prof-email" className="flex items-center gap-1.5">
                <span>Email Address</span>
                {isEmailVerified && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 text-xs font-medium text-[#2563EB]"
                    title="Verified Email"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 fill-[#2563EB] text-white" />
                    Verified
                  </span>
                )}
              </Label>
            </div>
            <div className="relative">
              <Input
                id="prof-email"
                type="email"
                disabled={!editing}
                className={isEmailVerified ? "pr-9" : ""}
                {...register("email")}
              />
              {isEmailVerified && (
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3"
                  title="Verified Email"
                >
                  <CheckCircle2 className="h-4 w-4 fill-[#2563EB] text-white" />
                </div>
              )}
            </div>
            {errors.email && (
              <p className="text-xs text-[#DC2626]">{errors.email.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="prof-phone">Phone Number</Label>
            <Input
              id="prof-phone"
              disabled={!editing}
              placeholder="e.g. +91 98765 43210"
              {...register("phone")}
            />
            {errors.phone && (
              <p className="text-xs text-[#DC2626]">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="prof-targetPreparation" className="flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-[#6B8F71]" />
              <span>Target Preparation / Career Goal</span>
            </Label>
            <Input
              id="prof-targetPreparation"
              disabled={!editing}
              placeholder="e.g. Fullstack Web Dev, Data Science, UPSC, SSC, MERN"
              {...register("targetPreparation")}
            />
            {errors.targetPreparation && (
              <p className="text-xs text-[#DC2626]">
                {errors.targetPreparation.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="prof-location">Location</Label>
          <Input
            id="prof-location"
            disabled={!editing}
            placeholder="City, Country"
            {...register("location")}
          />
          {errors.location && (
            <p className="text-xs text-[#DC2626]">
              {errors.location.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="prof-bio">Bio</Label>
          <Textarea
            id="prof-bio"
            rows={3}
            disabled={!editing}
            {...register("bio")}
          />
          {errors.bio && (
            <p className="text-xs text-[#DC2626]">{errors.bio.message}</p>
          )}
        </div>

        <div className="border-t border-[#E5E7EB] pt-5">
          <h3 className="mb-4 text-sm font-semibold text-[#1F2937]">
            Social Links
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="prof-web">Website</Label>
              <Input
                id="prof-web"
                disabled={!editing}
                placeholder="https://..."
                {...register("website")}
              />
              {errors.website && (
                <p className="text-xs text-[#DC2626]">
                  {errors.website.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="prof-li">LinkedIn</Label>
              <Input
                id="prof-li"
                disabled={!editing}
                placeholder="https://linkedin.com/in/..."
                {...register("linkedin")}
              />
              {errors.linkedin && (
                <p className="text-xs text-[#DC2626]">
                  {errors.linkedin.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="prof-gh">GitHub</Label>
              <Input
                id="prof-gh"
                disabled={!editing}
                placeholder="https://github.com/..."
                {...register("github")}
              />
              {errors.github && (
                <p className="text-xs text-[#DC2626]">
                  {errors.github.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {editing && (
          <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#E5E7EB] pt-4">
            <Button type="button" variant="outline" onClick={handleCancel}>
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}

