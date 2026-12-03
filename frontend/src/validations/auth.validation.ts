import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters."),
  rememberMe: z.boolean().optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters."),
    email: z.string().trim().email("Please enter a valid email address."),
    country: z
      .string()
      .trim()
      .min(2, "Please select your country."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "You must accept the Terms & Conditions and Privacy Policy.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const becomeInstructorSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name."),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid contact phone number."),
  professionalTitle: z
    .string()
    .trim()
    .min(3, "Please enter your professional title."),
  experience: z
    .string()
    .trim()
    .min(2, "Please share your years or summary of experience."),
  skills: z
    .string()
    .trim()
    .min(2, "List at least one skill (comma-separated)."),
  shortBio: z
    .string()
    .trim()
    .min(30, "Short biography must be at least 30 characters."),
  whyTeach: z
    .string()
    .trim()
    .min(25, "Please share at least 25 characters about why you want to teach."),
});

export type BecomeInstructorFormValues = z.infer<typeof becomeInstructorSchema>;

export const firstLoginPasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Please enter your temporary password."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type FirstLoginPasswordFormValues = z.infer<typeof firstLoginPasswordSchema>;

export const provisionUserSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters."),
  email: z.string().trim().email("Please enter a valid email address."),
  tempPassword: z.string().min(6, "Temporary password must be at least 6 characters."),
  role: z.enum(["instructor", "admin"]).default("instructor"),
});

export type ProvisionUserFormValues = z.infer<typeof provisionUserSchema>;


