import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password",
  description:
    "Request password recovery instructions for your Verdant Academy account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      badge="Account Recovery"
      heading="Recover Access to Your Account."
      description="Enter your registered email address below and we will send you secure password reset instructions."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}

