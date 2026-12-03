"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F9FAF9] px-4 py-16 text-center">
      <div className="max-w-md rounded-[16px] border border-[#E5E7EB] bg-white p-8 shadow-xs">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#1F2937]">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-[#6B7280]">
          An unexpected client error occurred while rendering this view. Try refreshing or returning home.
        </p>
        {error && (
          <div className="mt-4 max-h-48 overflow-auto rounded-[8px] border border-red-200 bg-red-50 p-3 text-left font-mono text-xs text-red-700">
            <p className="font-bold">{error.name || "Error"}: {error.message || "Unknown error"}</p>
            {error.stack && (
              <pre className="mt-2 whitespace-pre-wrap text-[11px] text-red-600">{error.stack}</pre>
            )}
          </div>
        )}
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button onClick={reset} variant="default">
            <RotateCcw className="h-4 w-4" />
            Try Again
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Return Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

