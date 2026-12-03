import Link from "next/link";
import { Compass, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/common/BrandLogo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F9FAF9] px-4 py-16 text-center">
      <BrandLogo className="mb-8" />
      <div className="max-w-md rounded-[16px] border border-[#E5E7EB] bg-white p-8 shadow-xs">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
          <Compass className="h-6 w-6" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#6B8F71]">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#1F2937]">
          We could not find that page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
          The page or course link you followed may have moved or does not exist. Explore our catalog or return to the homepage.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Back Home
            </Link>
          </Button>
          <Button asChild>
            <Link href="/courses">Explore Courses</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

