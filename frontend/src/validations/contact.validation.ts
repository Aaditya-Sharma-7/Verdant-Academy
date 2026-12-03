import { z } from "zod";

export const contactSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters)."),
  email: z.string().trim().email("Please enter a valid email address."),
  subject: z
    .string()
    .trim()
    .min(3, "Please provide a brief subject (at least 3 characters)."),
  message: z
    .string()
    .trim()
    .min(15, "Please include at least 15 characters in your message."),
});

export type ContactFormValues = z.infer<typeof contactSchema>;

