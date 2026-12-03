"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Edit2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/providers/AuthProvider";
import { useInstructor } from "@/providers/InstructorProvider";
import {
  instructorProfileSchema,
  type InstructorProfileFormValues,
} from "@/validations";

export function InstructorProfileView() {
  const { profile, updateProfile } = useInstructor();
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);

  const effectiveName = profile.name || user?.name || "Instructor";
  const effectiveTitle = profile.title || user?.headline || "Instructor";
  const effectiveAvatar = profile.avatar || user?.avatar || "/instructors/claire-dubois.svg";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InstructorProfileFormValues>({
    resolver: zodResolver(instructorProfileSchema),
    defaultValues: {
      name: effectiveName,
      title: effectiveTitle,
      experience: profile.experience,
      skillsText: profile.skills.join(", "),
      bio: profile.bio || user?.bio || "",
      website: profile.website,
      linkedin: profile.linkedin,
      github: profile.github,
      x: profile.x,
    },
  });

  const startEdit = () => {
    reset({
      name: effectiveName,
      title: effectiveTitle,
      experience: profile.experience,
      skillsText: profile.skills.join(", "),
      bio: profile.bio || user?.bio || "",
      website: profile.website,
      linkedin: profile.linkedin,
      github: profile.github,
      x: profile.x,
    });
    setEditing(true);
  };

  const onSubmit = (values: InstructorProfileFormValues) => {
    updateProfile({
      name: values.name,
      title: values.title,
      experience: values.experience,
      skills: values.skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      bio: values.bio,
      website: values.website ?? "",
      linkedin: values.linkedin ?? "",
      github: values.github ?? "",
      x: values.x ?? "",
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
            Instructor Profile
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Update your public instructor biography, credentials, and social links.
          </p>
        </div>

        {!editing && (
          <Button type="button" onClick={startEdit}>
            <Edit2 className="h-4 w-4" />
            Edit Profile
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-5 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[#D5E1D7] bg-[#EEF3EE]">
            <Image
              src={effectiveAvatar}
              alt={effectiveName}
              width={80}
              height={80}
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#1F2937]">{effectiveName}</h2>
            <p className="text-sm font-medium text-[#6B8F71]">{effectiveTitle}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {profile.skills.map((skill) => (
                <Badge key={skill} variant="outline">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] px-3.5 py-2 text-xs font-medium text-[#374151] hover:bg-[#EEF3EE]">
          <Camera className="h-4 w-4 text-[#6B8F71]" />
          Change Photo
          <input
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="sr-only"
          />
        </label>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ip-name">Full Name</Label>
            <Input id="ip-name" disabled={!editing} {...register("name")} />
            {errors.name && (
              <p className="text-xs text-[#DC2626]">{errors.name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="ip-title">Professional Title</Label>
            <Input id="ip-title" disabled={!editing} {...register("title")} />
            {errors.title && (
              <p className="text-xs text-[#DC2626]">{errors.title.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ip-exp">Experience</Label>
            <Input id="ip-exp" disabled={!editing} {...register("experience")} />
            {errors.experience && (
              <p className="text-xs text-[#DC2626]">
                {errors.experience.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="ip-skills">Skills (comma-separated)</Label>
            <Input
              id="ip-skills"
              disabled={!editing}
              {...register("skillsText")}
            />
            {errors.skillsText && (
              <p className="text-xs text-[#DC2626]">
                {errors.skillsText.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ip-bio">Biography</Label>
          <Textarea
            id="ip-bio"
            rows={4}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ip-web">Website</Label>
              <Input id="ip-web" disabled={!editing} {...register("website")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ip-li">LinkedIn</Label>
              <Input id="ip-li" disabled={!editing} {...register("linkedin")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ip-gh">GitHub</Label>
              <Input id="ip-gh" disabled={!editing} {...register("github")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ip-x">X (Twitter)</Label>
              <Input id="ip-x" disabled={!editing} {...register("x")} />
            </div>
          </div>
        </div>

        {editing && (
          <div className="flex justify-end gap-2.5 border-t border-[#E5E7EB] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                setEditing(false);
              }}
            >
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

