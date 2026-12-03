"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  ArrowRight,
  Globe,
  Loader2,
  Lock,
  Mail,
  Shield,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { useAuth } from "@/providers/AuthProvider";
import { loginSchema, type LoginFormValues } from "@/validations";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "/admin/dashboard";

  const { user, loginWithCredentials, logoutDemo } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: true,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    setAuthError(null);
    try {
      const loggedUser = await loginWithCredentials({
        email: values.email,
        password: values.password,
        role: "admin",
        rememberMe: values.rememberMe,
      });

      if (loggedUser.role === "admin") {
        const dest =
          from && from.startsWith("/admin") && from !== "/admin/login"
            ? from
            : "/admin/dashboard";
        router.push(dest);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Authentication failed.";
      setAuthError(message);
    } finally {
      setSubmitting(false);
    }
  };

  // If already logged in as Admin, show quick redirect option
  if (user && user.role === "admin") {
    return (
      <div className="space-y-6 rounded-[16px] border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-xs">
        <div className="rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] p-4 text-center">
          <Badge className="mb-2 bg-[#6B8F71] text-white">Active Administrator Session</Badge>
          <h2 className="text-lg font-bold text-[#1F2937]">{user.name}</h2>
          <p className="text-xs text-[#6B7280]">{user.email}</p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button asChild className="flex-1">
            <Link href="/admin/dashboard">
              Open Admin Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" onClick={logoutDemo}>
            Sign Out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-[16px] border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-xs">
      <div>
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#374151] text-white">
            <Shield className="h-4 w-4 text-[#6B8F71]" />
          </span>
          <Badge variant="outline" className="text-xs font-semibold text-[#374151]">
            Restricted Admin Portal
          </Badge>
        </div>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#1F2937]">
          Sign In as Administrator
        </h2>
        <p className="mt-1 text-sm text-[#6B7280]">
          Enter your authorized Verdant Academy administrative credentials to access system management.
        </p>
      </div>

      {authError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#DC2626]"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="admin-email">Admin Email Address</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="admin@example.com"
              aria-invalid={Boolean(errors.email)}
              className="pl-9"
              {...register("email")}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-[#DC2626]">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="admin-password">Master Password</Label>
          <PasswordInput
            id="admin-password"
            autoComplete="current-password"
            placeholder="••••••••"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password && (
            <p className="text-xs text-[#DC2626]">{errors.password.message}</p>
          )}
        </div>

        <div className="flex items-center justify-between text-xs">
          <Controller
            control={control}
            name="rememberMe"
            render={({ field }) => (
              <label className="flex cursor-pointer items-center gap-2 text-[#374151]">
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
                Remember admin session
              </label>
            )}
          />
        </div>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full h-10 gap-2 bg-[#374151] hover:bg-[#1F2937] text-white"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Verifying Authorization...
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              Authenticate Administrator
            </>
          )}
        </Button>
      </form>

      {/* Security Policies notice */}
      <div className="border-t border-[#E5E7EB] pt-4 text-center space-y-2 text-xs text-[#6B7280]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#4B5563]">
          <AlertTriangle className="h-3.5 w-3.5 text-[#CA8A04]" />
          Public registration is disabled. Only existing administrators can create admin accounts.
        </p>
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-medium text-[#6B8F71] hover:underline"
          >
            <Globe className="h-3 w-3" />
            Return to public website
          </Link>
        </div>
      </div>
    </div>
  );
}

