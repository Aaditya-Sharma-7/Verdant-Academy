"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error("Root level error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#F9FAF9] px-4 py-16 text-center text-[#1F2937]">
        <div className="max-w-md rounded-[16px] border border-[#E5E7EB] bg-white p-8 shadow-xs">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1F2937]">
            Application Error
          </h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            Something unexpected occurred at the root level. Try reloading the view below.
          </p>
          {error && (
            <div className="mt-4 max-h-48 overflow-auto rounded bg-red-50 p-3 text-left font-mono text-xs text-red-700 border border-red-200">
              <p className="font-bold">{error.name}: {error.message}</p>
              {error.digest && <p className="text-[10px] text-gray-500">Digest: {error.digest}</p>}
              {error.stack && (
                <pre className="mt-2 whitespace-pre-wrap text-[10px]">{error.stack}</pre>
              )}
            </div>
          )}
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] bg-[#6B8F71] px-5 text-sm font-medium text-white hover:bg-[#587A5E]"
            >
              <RotateCcw className="h-4 w-4" />
              Reload View
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  try {
                    Object.keys(localStorage)
                      .filter((k) => k.startsWith("verdant_"))
                      .forEach((k) => localStorage.removeItem(k));
                    document.cookie = "verdant_client_session=; path=/; max-age=0;";
                  } catch {}
                  router.push("/");
                }
              }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] border border-[#E5E7EB] bg-white px-5 text-sm font-medium text-[#374151] hover:bg-[#F9FAF9]"
            >
              Reset & Return Home
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

