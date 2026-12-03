"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrengthIndicator } from "@/components/auth/PasswordStrengthIndicator";
import { useAuth } from "@/providers/AuthProvider";
import { useCurrency } from "@/providers/CurrencyProvider";
import { registerSchema, type RegisterFormValues } from "@/validations";
import { resendVerificationApi } from "@/lib/services/auth.service";

const COUNTRY_OPTIONS = [
  { code: "IN", label: "India (INR ₹)" },
  { code: "US", label: "United States (USD $)" },
  { code: "GB", label: "United Kingdom (USD $)" },
  { code: "CA", label: "Canada (USD $)" },
  { code: "AU", label: "Australia (USD $)" },
  { code: "DE", label: "Germany (USD $)" },
  { code: "SG", label: "Singapore (USD $)" },
  { code: "AE", label: "United Arab Emirates (USD $)" },
  { code: "OTHER", label: "Other Country (USD $)" },
];

export function RegisterForm() {
  const router = useRouter();
  const { registerDemo } = useAuth();
  const { country: detectedCountry, currency } = useCurrency();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [registeredEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);

  const defaultCountry =
    detectedCountry && COUNTRY_OPTIONS.some((c) => c.code === detectedCountry)
      ? detectedCountry
      : currency === "INR"
        ? "IN"
        : "US";

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, dirtyFields },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      country: defaultCountry,
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  useEffect(() => {
    if (!dirtyFields.country) {
      setValue("country", defaultCountry);
    }
  }, [defaultCountry, dirtyFields.country, setValue]);

  const watchedPassword = useWatch({ control, name: "password", defaultValue: "" });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await registerDemo(
        values.fullName,
        values.email,
        values.password,
        values.country
      );
      router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to create account.";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (registeredEmail) {
    return (
      <div className="space-y-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#16A34A]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#1F2937]">
            Account Created! Verify Your Email
          </h2>
          <p className="text-sm leading-relaxed text-[#6B7280]">
            Welcome to Verdant Academy! We have sent a verification link to{" "}
            <strong className="text-[#1F2937]">{registeredEmail}</strong>. Please
            check your inbox and click the link to confirm your email address.
          </p>
        </div>

        <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-3 text-xs text-[#6B7280]">
          <p className="font-semibold text-[#1F2937]">Important Notice:</p>
          <p className="mt-0.5 leading-relaxed">
            Verification links expire after 24 hours. Your session is active, so you can explore courses right away while your verification is pending.
          </p>
        </div>

        {resendSuccess && (
          <p className="rounded-[6px] border border-[#D5E1D7] bg-[#EEF3EE] p-2.5 text-xs text-[#16A34A]">
            {resendSuccess}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            size="lg"
            onClick={() => router.push("/student/dashboard")}
            className="flex-1"
          >
            Continue to Student Dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={resending}
            onClick={async () => {
              setResending(true);
              setResendSuccess(null);
              try {
                const res = await resendVerificationApi(registeredEmail);
                setResendSuccess(res.message);
                toast.success(res.message);
              } catch (err: unknown) {
                const msg =
                  err instanceof Error
                    ? err.message
                    : "Failed to resend verification link.";
                toast.error(msg);
              } finally {
                setResending(false);
              }
            }}
          >
            {resending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Resending...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Resend Link
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6B8F71]">
          Student Registration
        </p>
        <h2 className="mt-1 text-xl font-bold text-[#1F2937]">Create Your Student Account</h2>
        <p className="mt-1 text-sm text-[#6B7280]">
          Start learning with free and practitioner courses, saved wishlists, and verifiable completion certificates.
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
          <Label htmlFor="reg-fullName">Full Name</Label>
          <Input
            id="reg-fullName"
            autoComplete="name"
            placeholder="Alex Morgan"
            aria-invalid={Boolean(errors.fullName)}
            {...register("fullName")}
          />
          {errors.fullName && (
            <p className="text-xs text-[#DC2626]">{errors.fullName.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-email">Email Address</Label>
          <Input
            id="reg-email"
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

        <div className="space-y-2">
          <Label htmlFor="reg-country">Country / Region</Label>
          <Controller
            name="country"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  id="reg-country"
                  aria-invalid={Boolean(errors.country)}
                >
                  <SelectValue placeholder="Select your country" />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.code} value={opt.code}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <p className="text-[11px] text-[#6B7280]">
            Used to display course prices in INR (₹) for India or USD ($) internationally.
          </p>
          {errors.country && (
            <p className="text-xs text-[#DC2626]">{errors.country.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-password">Password</Label>
          <PasswordInput
            id="reg-password"
            autoComplete="new-password"
            placeholder="Create at least 8 characters"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          <PasswordStrengthIndicator password={watchedPassword} />
          {errors.password && (
            <p className="text-xs text-[#DC2626]">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-confirmPassword">Confirm Password</Label>
          <PasswordInput
            id="reg-confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            labelForToggle="Toggle confirm password visibility"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-[#DC2626]">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-start gap-2.5">
            <Controller
              name="acceptTerms"
              control={control}
              render={({ field }) => (
                <Checkbox
                  id="acceptTerms"
                  checked={Boolean(field.value)}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                  className="mt-0.5"
                />
              )}
            />
            <Label
              htmlFor="acceptTerms"
              className="cursor-pointer text-sm font-normal leading-relaxed text-[#374151]"
            >
              I agree to the{" "}
              <Link href="/terms" className="font-medium text-[#6B8F71] hover:underline">
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                className="font-medium text-[#6B8F71] hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </Label>
          </div>
          {errors.acceptTerms && (
            <p className="text-xs text-[#DC2626]">
              {errors.acceptTerms.message}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating Account...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              Create Account
            </>
          )}
        </Button>
      </form>

      <div className="border-t border-[#E5E7EB] pt-5 text-center text-sm text-[#6B7280] space-y-2">
        <p>
          Already have a student account?{" "}
          <Link
            href="/login?role=student"
            className="font-semibold text-[#6B8F71] hover:underline"
          >
            Sign In
          </Link>
        </p>
        <p className="text-xs text-[#6B7280]">
          Registration is for students only. Looking to teach?{" "}
          <Link
            href="/become-instructor"
            className="font-semibold text-[#6B8F71] hover:underline"
          >
            Apply to become an instructor →
          </Link>
        </p>
      </div>
    </div>
  );
}

