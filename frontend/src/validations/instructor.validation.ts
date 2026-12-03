import { z } from "zod";

export const instructorProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters."),
  title: z.string().trim().min(3, "Professional title is required."),
  experience: z.string().trim().min(3, "Experience summary is required."),
  skillsText: z.string().trim().min(2, "Enter at least one skill."),
  bio: z.string().trim().min(20, "Biography must be at least 20 characters."),
  website: z
    .string()
    .trim()
    .refine((v) => v === "" || v.startsWith("http"), "Use a valid URL starting with http.")
    .optional(),
  linkedin: z
    .string()
    .trim()
    .refine((v) => v === "" || v.startsWith("http"), "Use a valid URL starting with http.")
    .optional(),
  github: z
    .string()
    .trim()
    .refine((v) => v === "" || v.startsWith("http"), "Use a valid URL starting with http.")
    .optional(),
  x: z
    .string()
    .trim()
    .refine((v) => v === "" || v.startsWith("http"), "Use a valid URL starting with http.")
    .optional(),
});

export type InstructorProfileFormValues = z.infer<typeof instructorProfileSchema>;

export const payoutRequestSchema = z.object({
  amount: z.number().min(25, "Minimum payout request is ₹25."),
  method: z.string().trim().min(3, "Select a demo payout method."),
});

export type PayoutRequestFormValues = z.infer<typeof payoutRequestSchema>;

