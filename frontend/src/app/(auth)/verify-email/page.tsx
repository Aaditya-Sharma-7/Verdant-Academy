import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/common/BrandLogo";
import { VerifyEmailCard } from "@/components/auth/VerifyEmailCard";

export const metadata: Metadata = {
  title: "Verify Email",
  description:
    "Verify your email address for your Verdant Academy account.",
};

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-[#F9FAF9]">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-sm font-medium text-[#374151] transition-colors hover:bg-[#F3F4F6] hover:text-[#1F2937]"
          >
            <ArrowLeft className="h-4 w-4 text-[#6B8F71]" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <Suspense
          fallback={
            <div className="flex h-64 items-center justify-center rounded-[12px] border border-[#E5E7EB] bg-white text-sm text-[#6B7280]">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#6B8F71]" />
              Loading verification status...
            </div>
          }
        >
          <VerifyEmailCard />
        </Suspense>
      </main>
    </div>
  );
}

