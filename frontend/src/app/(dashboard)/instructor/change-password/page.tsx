"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrengthIndicator } from "@/components/auth/PasswordStrengthIndicator";
import { useAuth } from "@/providers/AuthProvider";
import {
  firstLoginPasswordSchema,
  type FirstLoginPasswordFormValues,
} from "@/validations";

export default function InstructorChangePasswordPage() {
  const router = useRouter();
  const { user, changePassword } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FirstLoginPasswordFormValues>({
    resolver: zodResolver(firstLoginPasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const watchedPassword = useWatch({
    control,
    name: "newPassword",
    defaultValue: "",
  });

  const onSubmit = async (values: FirstLoginPasswordFormValues) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await changePassword(values.newPassword, values.currentPassword);
      router.push("/instructor/dashboard");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg py-8 sm:py-12">
      <div className="space-y-6 rounded-[16px] border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#EEF3EE] text-[#6B8F71]">
              <KeyRound className="h-4 w-4" />
            </span>
            <Badge variant="outline" className="text-xs">
              First-Time Sign In
            </Badge>
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#1F2937]">
            Set Your Permanent Password
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Welcome to Verdant Academy, {user?.name || "Instructor"}. Your instructor account was created with a temporary password. Please set a private, secure password before accessing your dashboard.
          </p>
        </div>

        <div className="rounded-[12px] border border-[#D5E1D7] bg-[#F9FAF9] p-4 text-xs text-[#374151] space-y-1.5">
          <p className="font-semibold text-[#1F2937]">Password Requirements:</p>
          <ul className="space-y-1 text-[#6B7280]">
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#6B8F71]" />
              At least 8 characters in length
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#6B8F71]" />
              Include upper &amp; lower case letters and numbers
            </li>
          </ul>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="inst-current-pass">Temporary / Current Password</Label>
            <PasswordInput
              id="inst-current-pass"
              autoComplete="current-password"
              placeholder="Enter your temporary password"
              aria-invalid={Boolean(errors.currentPassword)}
              {...register("currentPassword")}
            />
            {errors.currentPassword && (
              <p className="text-xs text-[#DC2626]">
                {errors.currentPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="inst-new-pass">New Password</Label>
            <PasswordInput
              id="inst-new-pass"
              autoComplete="new-password"
              placeholder="••••••••"
              aria-invalid={Boolean(errors.newPassword)}
              {...register("newPassword")}
            />
            {errors.newPassword && (
              <p className="text-xs text-[#DC2626]">{errors.newPassword.message}</p>
            )}
            <PasswordStrengthIndicator password={watchedPassword} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="inst-confirm-pass">Confirm New Password</Label>
            <PasswordInput
              id="inst-confirm-pass"
              autoComplete="new-password"
              placeholder="••••••••"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-[#DC2626]">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="w-full h-10 gap-2 bg-[#6B8F71] hover:bg-[#587A5E] text-white"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Password...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Update Password &amp; Enter Dashboard
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}

