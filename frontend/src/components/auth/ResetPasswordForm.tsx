"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrengthIndicator } from "@/components/auth/PasswordStrengthIndicator";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/validations";
import { resetPasswordApi } from "@/lib/services/auth.service";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const urlToken = searchParams.get("token") || "";

  const [token, setToken] = useState(urlToken);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const watchedPassword = useWatch({
    control,
    name: "newPassword",
    defaultValue: "",
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    const activeToken = urlToken || token.trim();
    if (!activeToken) {
      setErrorMsg("Please enter or provide a valid password reset token.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await resetPasswordApi({
        token: activeToken,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      setCompleted(true);
      toast.success("Password updated successfully!");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to reset password.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) {
    return (
      <div className="space-y-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#16A34A]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#1F2937]">
            Password Updated Successfully
          </h2>
          <p className="text-sm leading-relaxed text-[#6B7280]">
            Your password has been successfully reset. You can now sign in with your new credentials.
          </p>
        </div>
        <Button asChild size="lg" className="w-full">
          <Link href="/login">
            Continue to Login
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
      <div>
        <h2 className="text-xl font-bold text-[#1F2937]">Choose a New Password</h2>
        <p className="mt-1 text-sm text-[#6B7280]">
          Create a strong password with at least 8 characters, mixed case, and numbers.
        </p>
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
        {!urlToken && (
          <div className="space-y-2">
            <Label htmlFor="reset-token">Reset Token</Label>
            <Input
              id="reset-token"
              placeholder="Paste the reset token from your email"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="reset-newPassword">New Password</Label>
          <PasswordInput
            id="reset-newPassword"
            autoComplete="new-password"
            placeholder="Enter new password"
            aria-invalid={Boolean(errors.newPassword)}
            {...register("newPassword")}
          />
          <PasswordStrengthIndicator password={watchedPassword} />
          {errors.newPassword && (
            <p className="text-xs text-[#DC2626]">
              {errors.newPassword.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="reset-confirmPassword">Confirm New Password</Label>
          <PasswordInput
            id="reset-confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter new password"
            labelForToggle="Toggle confirm new password visibility"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-[#DC2626]">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Updating Password...
            </>
          ) : (
            <>
              <KeyRound className="h-4 w-4" />
              Update Password
            </>
          )}
        </Button>
      </form>

      <div className="border-t border-[#E5E7EB] pt-5 text-center text-sm text-[#6B7280]">
        <Link href="/login" className="font-semibold text-[#6B8F71] hover:underline">
          Back to Login
        </Link>
      </div>
    </div>
  );
}

