import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CallToActionSection() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[16px] border border-[#D5E1D7] bg-[#EEF3EE] px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="mx-auto max-w-2xl space-y-4">
            <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
              Start Learning Something New Today.
            </h2>
            <p className="text-sm leading-relaxed text-[#374151] sm:text-base">
              Join a community of learners and start building your future.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 pt-3 sm:flex-row">
              <Button asChild size="lg" className="group">
                <Link href="/courses">
                  Explore Courses
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="bg-white">
                <Link href="/register">Create Free Account</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
