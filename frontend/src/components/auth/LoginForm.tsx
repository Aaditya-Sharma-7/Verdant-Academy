"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Shield,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { useAuth } from "@/providers/AuthProvider";
import { loginSchema, type LoginFormValues } from "@/validations";
import { cn } from "@/lib/utils";

type PortalRole = "student" | "instructor";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const fromParam = searchParams.get("from");

  const initialRole: PortalRole =
    roleParam === "instructor" ? "instructor" : "student";

  const [selectedRole, setSelectedRole] = useState<PortalRole | null>(null);
  const activeRole: PortalRole = selectedRole ?? initialRole;
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const { user, loginWithCredentials, logoutDemo } = useAuth();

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

  const handleRoleTabChange = (role: PortalRole) => {
    setSelectedRole(role);
    setAuthError(null);
  };

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    setAuthError(null);
    try {
      const loggedUser = await loginWithCredentials({
        email: values.email,
        password: values.password,
        role: activeRole,
        rememberMe: values.rememberMe,
      });

      const studentDest =
        fromParam && !fromParam.includes("/login")
          ? fromParam
          : "/student/dashboard";
      const instructorDest =
        fromParam && !fromParam.includes("/login")
          ? fromParam
          : "/instructor/dashboard";

      if (loggedUser.role === "student") {
        if (!loggedUser.emailVerified) {
          toast.info("Please verify your email address to access your dashboard.");
          router.push(
            `/verify-email?email=${encodeURIComponent(loggedUser.email)}`
          );
          return;
        }
        router.push(studentDest);
      } else if (loggedUser.role === "instructor") {
        if (loggedUser.mustChangePassword) {
          router.push("/instructor/change-password");
        } else {
          router.push(instructorDest);
        }
      } else if (loggedUser.role === "admin") {
        router.push("/admin/dashboard");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setAuthError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (user) {
    const dashboardTarget =
      user.role === "admin"
        ? "/admin/dashboard"
        : user.role === "instructor"
          ? user.mustChangePassword
            ? "/instructor/change-password"
            : "/instructor/dashboard"
          : "/student/dashboard";

    const isStudentUnverified = user.role === "student" && !user.emailVerified;

    return (
      <div className="space-y-6 rounded-[16px] border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-6">
          <div className="flex items-center gap-4">
            <Image
              src={user.avatar}
              alt={user.name}
              width={56}
              height={56}
              className="h-14 w-14 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] object-cover"
            />
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Active Session
                </Badge>
                {isStudentUnverified && (
                  <Badge className="border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]">
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    Unverified
                  </Badge>
                )}
              </div>
              <h2 className="text-xl font-bold text-[#1F2937]">{user.name}</h2>
              <p className="text-sm text-[#6B7280]">
                {user.email} · Role:{" "}
                <span className="font-semibold capitalize text-[#3B5941]">
                  {user.role}
                </span>
              </p>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={logoutDemo}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>

        {isStudentUnverified && (
          <div className="rounded-[12px] border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#92400E]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-sm text-[#B45309]">
                  Email Verification Pending
                </p>
                <p className="mt-1 leading-relaxed">
                  Please verify your email address to unlock certificate issuing, progress verification, and course completion badges.
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="border-[#F59E0B] text-[#B45309] hover:bg-[#FEF3C7] shrink-0">
                <Link href={`/verify-email?email=${encodeURIComponent(user.email)}`}>
                  Verify Now
                </Link>
              </Button>
            </div>
          </div>
        )}

        <div className="rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] p-4 text-sm text-[#374151]">
          <p className="font-semibold text-[#1F2937]">
            Assigned Workspace: {user.role.toUpperCase()}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#374151]">
            You are signed in with assigned {user.role} permissions. Role switching is disabled in accordance with Verdant Academy role-based access control.
          </p>
        </div>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Button asChild className="flex-1">
            <Link href={dashboardTarget}>
              Open {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Back to Website</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-[16px] border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-xs">
      {/* Role Selection Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6B8F71]">
          Account Portal
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1F2937]">
          Sign In to Verdant Academy
        </h2>
        <p className="mt-1 text-sm text-[#6B7280]">
          Choose your account type below to access your learning or teaching workspace.
        </p>
      </div>

      {/* Role Choice Tabs */}
      <div className="grid grid-cols-2 gap-2 rounded-[10px] bg-[#F9FAF9] p-1.5 border border-[#E5E7EB]">
        <button
          type="button"
          onClick={() => handleRoleTabChange("student")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-[8px] py-2.5 text-sm font-semibold transition-all",
            activeRole === "student"
              ? "bg-[#6B8F71] text-white shadow-xs"
              : "text-[#6B7280] hover:text-[#1F2937] hover:bg-white"
          )}
        >
          <User className="h-4 w-4" />
          <span>Student</span>
        </button>

        <button
          type="button"
          onClick={() => handleRoleTabChange("instructor")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-[8px] py-2.5 text-sm font-semibold transition-all",
            activeRole === "instructor"
              ? "bg-[#6B8F71] text-white shadow-xs"
              : "text-[#6B7280] hover:text-[#1F2937] hover:bg-white"
          )}
        >
          <GraduationCap className="h-4 w-4" />
          <span>Instructor</span>
        </button>
      </div>

      {/* Error Banner */}
      {authError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#DC2626]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{authError}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="auth-email">
            {activeRole === "student" ? "Student Email" : "Instructor Email"}
          </Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder={
                activeRole === "student"
                  ? "student@example.com"
                  : "instructor@example.com"
              }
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
          <div className="flex items-center justify-between">
            <Label htmlFor="auth-password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[#6B8F71] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="auth-password"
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
                Keep me signed in
              </label>
            )}
          />
        </div>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full h-10 gap-2 bg-[#6B8F71] hover:bg-[#587A5E] text-white"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              Sign In as {activeRole === "student" ? "Student" : "Instructor"}
            </>
          )}
        </Button>
      </form>

      {/* Role specific footer actions */}
      <div className="border-t border-[#E5E7EB] pt-4 text-center space-y-3">
        {activeRole === "student" ? (
          <p className="text-sm text-[#6B7280]">
            Don&apos;t have a student account yet?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#6B8F71] hover:underline"
            >
              Create Account
            </Link>
          </p>
        ) : (
          <div className="space-y-1 text-xs text-[#6B7280]">
            <p>
              Instructor accounts are created by administrator provision. No public registration.
            </p>
            <p>
              Want to join our teaching staff?{" "}
              <Link
                href="/become-instructor"
                className="font-semibold text-[#6B8F71] hover:underline"
              >
                Apply to become an instructor →
              </Link>
            </p>
          </div>
        )}

        {/* Discreet link to Admin Portal */}
        <div className="pt-2 border-t border-[#F3F4F6]">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] hover:text-[#1F2937] hover:underline"
          >
            <Shield className="h-3.5 w-3.5 text-[#374151]" />
            Administrator Sign In Portal →
          </Link>
        </div>
      </div>
    </div>
  );
}
