import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password",
  description:
    "Set a new password for your Verdant Academy account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      badge="Set New Password"
      heading="Secure Your Learning Account."
      description="Choose a strong new password and confirm it below to recover your account access."
    >
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}

