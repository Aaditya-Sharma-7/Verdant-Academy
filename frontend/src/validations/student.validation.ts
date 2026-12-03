import { z } from "zod";

export const studentProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters."),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z.string().trim().optional().or(z.literal("")),
  targetPreparation: z.string().trim().max(100, "Target preparation cannot exceed 100 characters.").optional().or(z.literal("")),
  location: z.string().trim().optional().or(z.literal("")),
  bio: z.string().trim().optional().or(z.literal("")),
  website: z
    .string()
    .trim()
    .refine((v) => !v || v === "" || v.startsWith("http"), "Enter a valid URL starting with http.")
    .optional(),
  linkedin: z
    .string()
    .trim()
    .refine((v) => !v || v === "" || v.startsWith("http"), "Enter a valid URL starting with http.")
    .optional(),
  github: z
    .string()
    .trim()
    .refine((v) => !v || v === "" || v.startsWith("http"), "Enter a valid URL starting with http.")
    .optional(),
});

export type StudentProfileFormValues = z.infer<typeof studentProfileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(6, "Enter your current password."),
    newPassword: z.string().min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const studentReviewSchema = z.object({
  courseId: z.string().min(1, "Select an enrolled course."),
  rating: z.number().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(12, "Please write at least 12 characters for your review."),
});

export type StudentReviewFormValues = z.infer<typeof studentReviewSchema>;

