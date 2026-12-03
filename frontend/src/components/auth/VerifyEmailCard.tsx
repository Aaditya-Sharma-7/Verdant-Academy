"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/providers/AuthProvider";
import {
  resendVerificationApi,
  verifyEmailApi,
} from "@/lib/services/auth.service";
import { getEmailProviderInfo } from "@/lib/utils/emailProvider";

export function VerifyEmailCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlToken = searchParams.get("token") || "";
  const urlEmail = searchParams.get("email") || "";

  const { user, pendingVerificationEmail, verifyPendingEmail } = useAuth();

  const [tokenVerified, setTokenVerified] = useState(false);
  const [verifyingToken, setVerifyingToken] = useState(Boolean(urlToken));
  const [verificationError, setVerificationError] = useState<string | null>(null);

  // Determine initial registered email from URL, pending verification state, or user session
  const initialEmail =
    urlEmail.trim() ||
    pendingVerificationEmail?.trim() ||
    user?.email?.trim() ||
    "";

  const [customEmail, setCustomEmail] = useState<string | null>(null);
  const resendEmail = customEmail ?? initialEmail;
  const setResendEmail = setCustomEmail;
  const [showEditEmail, setShowEditEmail] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendSuccessMsg, setResendSuccessMsg] = useState<string | null>(null);
  const [resendErrorMsg, setResendErrorMsg] = useState<string | null>(null);

  // Cooldown timer countdown for resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Submit token from URL parameter on initial mount
  useEffect(() => {
    if (!urlToken) return;

    let isMounted = true;
    async function executeVerification() {
      setVerifyingToken(true);
      setVerificationError(null);
      try {
        const result = await verifyEmailApi(urlToken);
        if (isMounted) {
          setTokenVerified(true);
          verifyPendingEmail();
          toast.success(result.message || "Email verified successfully!");
        }
      } catch (err: unknown) {
        if (isMounted) {
          const msg =
            err instanceof Error
              ? err.message
              : "Invalid or expired verification link.";
          setVerificationError(msg);
          toast.error(msg);
        }
      } finally {
        if (isMounted) {
          setVerifyingToken(false);
        }
      }
    }

    executeVerification();

    return () => {
      isMounted = false;
    };
  }, [urlToken, verifyPendingEmail]);

  // Resend verification email handler
  const handleResend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const target = resendEmail.trim().toLowerCase();
    if (!target || !target.includes("@")) {
      setResendErrorMsg("Please enter a valid email address.");
      toast.error("Please enter a valid email address.");
      return;
    }

    setResending(true);
    setResendSuccessMsg(null);
    setResendErrorMsg(null);

    try {
      const res = await resendVerificationApi(target);
      const msg =
        res.message ||
        `A fresh verification link has been sent to ${target}.`;
      setResendSuccessMsg(msg);
      setResendCooldown(30); // 30s rate-limit cooldown
      toast.success(msg);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to resend verification link.";
      setResendErrorMsg(msg);
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  const isAlreadyVerified = user?.emailVerified === true || tokenVerified;
  const displayEmail = resendEmail || "your registered email";
  const providerInfo = getEmailProviderInfo(resendEmail);

  const handleOpenEmailProvider = () => {
    if (!providerInfo.url) return;
    if (providerInfo.isWebmail) {
      window.open(providerInfo.url, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = providerInfo.url;
    }
  };

  return (
    <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-6 sm:p-10 text-center shadow-xs">
      <div className="mx-auto max-w-xs overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-3">
        <Image
          src="/images/auth/verify-email.svg"
          alt="Email verification"
          width={360}
          height={240}
          priority
          className="h-auto w-full rounded-[8px]"
        />
      </div>

      {/* STATE 1: TOKEN VERIFICATION IN PROGRESS */}
      {verifyingToken && (
        <div className="mt-8 space-y-4">
          <Badge className="border-[#D5E1D7] bg-[#EEF3EE] text-[#16A34A] py-1 px-3">
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            Validating Credentials
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Verifying Your Email Address...
          </h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#6B7280]">
            Please wait while we confirm your security verification token with the Verdant Academy servers.
          </p>
        </div>
      )}

      {/* STATE 2: TOKEN VERIFICATION SUCCEEDED OR ALREADY VERIFIED */}
      {!verifyingToken && isAlreadyVerified && (
        <div className="mt-8 space-y-4">
          <Badge className="border-[#D5E1D7] bg-[#EEF3EE] text-[#16A34A] py-1 px-3 font-medium">
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
            Email Verified
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            You&apos;re All Set!
          </h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#4B5563]">
            Your email address has been successfully verified. Your student dashboard and course catalog access are now fully unlocked.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button
              size="lg"
              className="bg-[#16A34A] hover:bg-[#15803D] text-white font-medium"
              onClick={() => router.push(user ? "/student/dashboard" : "/login")}
            >
              {user ? "Continue to Dashboard" : "Sign In to Your Account"}
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/courses">Browse Catalog</Link>
            </Button>
          </div>
        </div>
      )}

      {/* STATE 3: TOKEN VERIFICATION FAILED (EXPIRED, INVALID, REUSED) */}
      {!verifyingToken && !isAlreadyVerified && verificationError && (
        <div className="mt-8 space-y-4">
          <Badge className="border-[#FCA5A5] bg-[#FEF2F2] text-[#DC2626] py-1 px-3 font-medium">
            <AlertCircle className="mr-1.5 h-3.5 w-3.5" />
            Verification Link Issue
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Verification Link Invalid or Expired
          </h2>
          <div className="mx-auto max-w-md rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#DC2626]">
            {verificationError}
          </div>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-[#6B7280]">
            Verification links expire after 24 hours and may only be used once. You can request a fresh verification link below.
          </p>

          <form
            onSubmit={handleResend}
            className="mx-auto mt-5 max-w-md space-y-3 text-left"
          >
            <div className="space-y-1">
              <label
                htmlFor="resend-email-err-input"
                className="text-xs font-medium text-[#374151]"
              >
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <Input
                  id="resend-email-err-input"
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="pl-9 h-10 text-sm"
                  required
                />
              </div>
            </div>

            {resendSuccessMsg && (
              <p className="rounded-[6px] border border-[#D5E1D7] bg-[#EEF3EE] p-2.5 text-xs text-[#16A34A]">
                {resendSuccessMsg}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={resending || resendCooldown > 0}
              className="w-full bg-[#16A34A] hover:bg-[#15803D] text-white"
            >
              {resending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending Link...
                </>
              ) : resendCooldown > 0 ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 text-[#D1D5DB]" />
                  Resend in {resendCooldown}s
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Send Fresh Verification Link
                </>
              )}
            </Button>
          </form>

          <div className="pt-2">
            <Button asChild variant="ghost" size="sm" className="text-[#6B7280] hover:text-[#1F2937]">
              <Link href="/login" className="inline-flex items-center gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Login
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* STATE 4: DEDICATED "CHECK YOUR EMAIL" SCREEN (NO TOKEN / PENDING VERIFICATION) */}
      {!verifyingToken && !isAlreadyVerified && !verificationError && (
        <div className="mt-8 space-y-5">
          <Badge variant="outline" className="border-[#D5E1D7] bg-[#F4F7F4] text-[#16A34A] py-1 px-3 font-medium">
            <Mail className="mr-1.5 h-3.5 w-3.5" />
            Check Your Inbox
          </Badge>

          {/* Heading: Requirement 1 */}
          <h2 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Verify Your Email
          </h2>

          {/* Explanation message: Requirement 2 */}
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#4B5563]">
            We have sent a verification link to your email address. Please click the link inside to confirm your account and access your student dashboard.
          </p>

          {/* Display Registered Email Address: Requirement 3 */}
          <div className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-[10px] border border-[#D5E1D7] bg-[#F4F7F4] px-4 py-3 text-sm text-[#1F2937]">
            <Mail className="h-4 w-4 text-[#16A34A] shrink-0" />
            <span className="font-semibold break-all">{displayEmail}</span>
          </div>

          {/* Action Alerts */}
          {resendSuccessMsg && (
            <div className="mx-auto max-w-md flex items-start gap-2 rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] p-3 text-left text-xs text-[#16A34A]">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">New verification link sent!</p>
                <p className="mt-0.5">{resendSuccessMsg}</p>
              </div>
            </div>
          )}

          {resendErrorMsg && (
            <div className="mx-auto max-w-md flex items-start gap-2 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-left text-xs text-[#DC2626]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Could not resend verification email</p>
                <p className="mt-0.5">{resendErrorMsg}</p>
              </div>
            </div>
          )}

          {/* Primary Action: Open Your Email Button (Requirements 4 & 5) */}
          <div className="mx-auto max-w-md space-y-3 pt-2">
            <Button
              type="button"
              size="lg"
              onClick={handleOpenEmailProvider}
              className="w-full bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold shadow-xs"
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              Open Your Email {providerInfo.isWebmail ? `(${providerInfo.providerName})` : ""}
            </Button>

            {/* Secondary Action: Resend Verification Email (Requirement 6) */}
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={resending || resendCooldown > 0}
              onClick={() => handleResend()}
              className="w-full border-[#D1D5DB] text-[#374151] hover:bg-[#F9FAF9]"
            >
              {resending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#16A34A]" />
                  Sending Link...
                </>
              ) : resendCooldown > 0 ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 text-[#9CA3AF]" />
                  Resend Available in {resendCooldown}s
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Resend Verification Email
                </>
              )}
            </Button>
          </div>

          {/* Optional inline email correction toggle */}
          <div className="mx-auto max-w-md text-xs text-[#6B7280]">
            {!showEditEmail ? (
              <button
                type="button"
                onClick={() => setShowEditEmail(true)}
                className="text-[#6B8F71] hover:underline hover:text-[#16A34A]"
              >
                Wrong email address? Click to change
              </button>
            ) : (
              <form onSubmit={handleResend} className="mt-3 space-y-2 text-left">
                <label
                  htmlFor="change-email-input"
                  className="font-medium text-[#374151]"
                >
                  Update Email Address:
                </label>
                <div className="flex gap-2">
                  <Input
                    id="change-email-input"
                    type="email"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="new.email@example.com"
                    className="h-9 text-xs"
                    required
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={resending}
                    className="bg-[#16A34A] hover:bg-[#15803D] text-white shrink-0"
                  >
                    Resend
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Helpful tips box */}
          <div className="mx-auto max-w-md rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-3 text-left text-xs text-[#6B7280]">
            <p className="font-semibold text-[#1F2937]">Quick Troubleshooting:</p>
            <ul className="mt-1 list-inside list-disc space-y-0.5">
              <li>Check your Spam, Junk, or Promotions tab if not in Primary inbox.</li>
              <li>Verification links remain active for 24 hours.</li>
              <li>Once verified, your account immediately gains dashboard access.</li>
            </ul>
          </div>

          {/* Back to Login: Requirement 7 */}
          <div className="pt-2">
            <Button asChild variant="ghost" size="sm" className="text-[#6B7280] hover:text-[#1F2937]">
              <Link href="/login" className="inline-flex items-center gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Login
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="mt-8 border-t border-[#E5E7EB] pt-5 text-xs text-[#6B7280]">
        Need help?{" "}
        <Link href="/contact" className="font-semibold text-[#6B8F71] hover:underline">
          Contact Support
        </Link>{" "}
        or{" "}
        <Link href="/" className="font-semibold text-[#6B8F71] hover:underline">
          Return to Home
        </Link>
      </div>
    </div>
  );
}
