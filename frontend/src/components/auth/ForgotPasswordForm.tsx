"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/validations";
import { forgotPasswordApi } from "@/lib/services/auth.service";

export function ForgotPasswordForm() {
  const [submitting, setSubmitting] = useState(false);
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await forgotPasswordApi(values.email);
      setSentEmail(values.email);
      toast.success(`Password reset instructions sent to ${values.email}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to process reset request.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (sentEmail) {
    return (
      <div className="space-y-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#16A34A]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#1F2937]">
            Check Your Inbox
          </h2>
          <p className="text-sm leading-relaxed text-[#6B7280]">
            If an account matches <strong className="text-[#1F2937]">{sentEmail}</strong>, instructions and a secure password reset link have been dispatched.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild className="flex-1">
            <Link href="/login">
              Return to Login
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setSentEmail(null)}
          >
            Try Another Email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
      <div>
        <h2 className="text-xl font-bold text-[#1F2937]">Reset Your Password</h2>
        <p className="mt-1 text-sm text-[#6B7280]">
          Enter your account email and we will send recovery instructions.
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
        <div className="space-y-2">
          <Label htmlFor="forgot-email">Email Address</Label>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="alex@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-[#DC2626]">{errors.email.message}</p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending Reset Link...
            </>
          ) : (
            <>
              <Mail className="h-4 w-4" />
              Send Reset Instructions
            </>
          )}
        </Button>
      </form>

      <div className="border-t border-[#E5E7EB] pt-5 text-center text-sm text-[#6B7280]">
        Remembered your password?{" "}
        <Link href="/login" className="font-semibold text-[#6B8F71] hover:underline">
          Back to Login
        </Link>
      </div>
    </div>
  );
}

