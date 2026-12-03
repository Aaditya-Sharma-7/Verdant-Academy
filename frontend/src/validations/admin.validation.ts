import { z } from "zod";

export const adminCategorySchema = z.object({
  name: z.string().min(2, "Category name must be at least 2 characters").max(50),
  slug: z.string().min(2, "Slug must be at least 2 characters").regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  description: z.string().min(10, "Description must be at least 10 characters").max(300),
  image: z.string().min(1, "Please provide an image path or icon"),
  status: z.enum(["Active", "Hidden"]),
});

export type AdminCategoryFormValues = z.infer<typeof adminCategorySchema>;

export const adminCouponSchema = z.object({
  code: z
    .string()
    .min(3, "Coupon code must be at least 3 characters")
    .max(20, "Coupon code must not exceed 20 characters")
    .regex(/^[A-Z0-9_-]+$/, "Code must contain only uppercase letters, numbers, hyphens, and underscores"),
  discountType: z.enum(["Percentage", "Fixed"]),
  discountValue: z.coerce.number().positive("Discount value must be greater than 0"),
  minPurchase: z.coerce.number().min(0, "Minimum purchase must be 0 or higher"),
  expiryDate: z.string().min(1, "Please select an expiration date"),
  usageLimit: z.coerce.number().int().positive("Usage limit must be at least 1"),
  status: z.enum(["Active", "Expired", "Disabled"]),
});

export type AdminCouponFormValues = z.infer<typeof adminCouponSchema>;

export const adminBannerSchema = z.object({
  title: z.string().min(3, "Banner title must be at least 3 characters").max(100),
  description: z.string().min(10, "Description must be at least 10 characters").max(250),
  image: z.string().min(1, "Please select or provide a banner image path"),
  buttonText: z.string().min(2, "Button text must be at least 2 characters").max(30),
  buttonLink: z.string().min(1, "Button link is required"),
  status: z.enum(["Active", "Inactive"]),
});

export type AdminBannerFormValues = z.infer<typeof adminBannerSchema>;

export const adminAnnouncementSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(120),
  description: z.string().min(10, "Description must be at least 10 characters").max(1000),
  targetAudience: z.enum(["All Users", "Students Only", "Instructors Only"]),
  status: z.enum(["Published", "Draft"]),
});

export type AdminAnnouncementFormValues = z.infer<typeof adminAnnouncementSchema>;

export const adminPlatformSettingsSchema = z.object({
  platformName: z.string().min(2, "Platform name is required"),
  tagline: z.string().min(5, "Tagline must be at least 5 characters"),
  supportEmail: z.string().email("Please enter a valid support email address"),
  contactPhone: z.string().min(6, "Contact phone is required"),
  address: z.string().min(5, "Address is required"),
  currency: z.string().min(1, "Currency is required"),
  defaultTimezone: z.string().min(1, "Timezone is required"),
  courseApprovalRequired: z.boolean(),
  allowInstructorRegistration: z.boolean(),
  allowCourseReviews: z.boolean(),
  maintenanceMode: z.boolean(),
  emailNotifications: z.object({
    newOrders: z.boolean(),
    newApplications: z.boolean(),
    newSubmissions: z.boolean(),
    systemAlerts: z.boolean(),
  }),
});

export type AdminPlatformSettingsFormValues = z.infer<typeof adminPlatformSettingsSchema>;

export const adminSupportReplySchema = z.object({
  message: z.string().min(2, "Reply message cannot be empty").max(2000),
});

export type AdminSupportReplyFormValues = z.infer<typeof adminSupportReplySchema>;

export const adminUserEditSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  role: z.enum(["student", "instructor", "admin"]),
  status: z.enum(["Active", "Suspended"]),
});

export type AdminUserEditFormValues = z.infer<typeof adminUserEditSchema>;

export const adminCourseFeedbackSchema = z.object({
  feedback: z.string().min(5, "Please provide feedback or change requests (min 5 characters)"),
});

export type AdminCourseFeedbackFormValues = z.infer<typeof adminCourseFeedbackSchema>;

