import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/common/ThemeToggle";

interface AuthShellProps {
  badge?: string;
  heading: string;
  description: string;
  highlights?: string[];
  children: React.ReactNode;
}

export function AuthShell({
  badge = "Verdant Academy",
  heading,
  description,
  highlights = [
    "Self-paced practitioner courses with lifetime access",
    "Curated curriculum across 10 specialized disciplines",
    "Verified certificates upon course completion",
  ],
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#F9FAF9]">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo />
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-sm font-medium text-[#374151] transition-colors hover:bg-[#F3F4F6] hover:text-[#1F2937]"
            >
              <ArrowLeft className="h-4 w-4 text-[#6B8F71]" />
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left brand panel */}
          <div className="space-y-6 lg:sticky lg:top-10 lg:col-span-5">
            <div className="space-y-3">
              <Badge>{badge}</Badge>
              <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                {heading}
              </h1>
              <p className="text-sm leading-relaxed text-[#6B7280] sm:text-base">
                {description}
              </p>
            </div>

            <div className="hidden overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white p-3 shadow-xs lg:block">
              <Image
                src="/images/auth/auth-welcome.svg"
                alt="Verdant Academy learning workspace"
                width={520}
                height={400}
                priority
                className="h-auto w-full rounded-[12px] border border-[#E5E7EB]"
              />
            </div>

            <ul className="hidden space-y-2.5 lg:block">
              {highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[#374151]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6B8F71]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right form card */}
          <div className="lg:col-span-7">{children}</div>
        </div>
      </main>
    </div>
  );
}

