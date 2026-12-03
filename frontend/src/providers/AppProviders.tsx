"use client";

import React from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { AuthProvider } from "@/providers/AuthProvider";
import { CurrencyProvider } from "@/providers/CurrencyProvider";
import { StudentProvider } from "@/providers/StudentProvider";
import { InstructorProvider } from "@/providers/InstructorProvider";
import { AdminProvider } from "@/providers/AdminProvider";
import { StoreProvider } from "@/context/StoreContext";
import { CartWishlistDrawer } from "@/components/modals/CartWishlistDrawer";
import { AuthPhaseDialog } from "@/components/modals/AuthPhaseDialog";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      storageKey="verdant_theme_preference"
    >
      <CurrencyProvider>
        <AuthProvider>
          <StudentProvider>
            <InstructorProvider>
              <AdminProvider>
                <StoreProvider>
                  {children}
                  <CartWishlistDrawer />
                  <AuthPhaseDialog />
                  <Toaster
                    position="bottom-right"
                    toastOptions={{
                      className:
                        "border border-[#E5E7EB] dark:border-[#282E38] bg-white dark:bg-[#1A1E24] text-[#1F2937] dark:text-[#F3F4F6] shadow-lg rounded-[10px]",
                    }}
                  />
                </StoreProvider>
              </AdminProvider>
            </InstructorProvider>
          </StudentProvider>
        </AuthProvider>
      </CurrencyProvider>
    </ThemeProvider>
  );
}
