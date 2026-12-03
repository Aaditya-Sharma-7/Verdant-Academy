"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { LogOut, X } from "lucide-react";
import { BrandLogo } from "@/components/common/BrandLogo";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { useAuth } from "@/providers/AuthProvider";
import { cn } from "@/lib/utils";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
}

interface DashboardSidebarProps {
  roleLabel: string;
  items: SidebarNavItem[];
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

function SidebarContent({
  roleLabel,
  items,
  onNavigate,
  onRequestLogout,
}: {
  roleLabel: string;
  items: SidebarNavItem[];
  onNavigate?: () => void;
  onRequestLogout: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-5">
        <BrandLogo />
        <span className="rounded-[6px] border border-[#D5E1D7] bg-[#EEF3EE] px-2 py-0.5 text-[11px] font-semibold text-[#3B5941]">
          {roleLabel}
        </span>
      </div>

      <nav
        aria-label={`${roleLabel} navigation`}
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (!item.href.endsWith("/dashboard") &&
              !item.href.endsWith("/courses") &&
              pathname.startsWith(`${item.href}/`)) ||
            (item.href.endsWith("/courses") && pathname.endsWith("/edit"));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center justify-between rounded-[8px] px-3 py-2.5 text-sm font-medium transition-all duration-150 active:scale-[0.99]",
                active
                  ? "bg-[#EEF3EE] text-[#3B5941] font-semibold"
                  : "text-[#374151] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
              )}
            >
              <span className="flex items-center gap-3">
                <span
                  className={cn(
                    "shrink-0",
                    active ? "text-[#6B8F71]" : "text-[#6B7280]"
                  )}
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6B8F71] px-1.5 text-[11px] font-semibold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#E5E7EB] p-3">
        <button
          type="button"
          onClick={onRequestLogout}
          className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[#DC2626] transition-colors hover:bg-[#FEF2F2]"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export function DashboardSidebar({
  roleLabel,
  items,
  mobileOpen,
  onMobileOpenChange,
}: DashboardSidebarProps) {
  const router = useRouter();
  const { logoutDemo } = useAuth();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const handleConfirmLogout = () => {
    logoutDemo();
    router.push("/");
  };

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[#E5E7EB]">
        <SidebarContent
          roleLabel={roleLabel}
          items={items}
          onRequestLogout={() => setLogoutOpen(true)}
        />
      </aside>

      {/* Mobile Sidebar Drawer */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1F2937]/40 backdrop-blur-[2px] dialog-overlay-animate lg:hidden" />
          <DialogPrimitive.Content
            aria-label={`${roleLabel} navigation drawer`}
            className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[#E5E7EB] bg-white shadow-xl focus:outline-none drawer-animate lg:hidden"
          >
            <DialogPrimitive.Title className="sr-only">
              {roleLabel} Dashboard Navigation
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Close navigation drawer"
              className="absolute right-3 top-4 z-10 rounded-[6px] p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
            <SidebarContent
              roleLabel={roleLabel}
              items={items}
              onNavigate={() => onMobileOpenChange(false)}
              onRequestLogout={() => {
                onMobileOpenChange(false);
                setLogoutOpen(true);
              }}
            />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <ConfirmationDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Sign out of demo session?"
        description="You will be returned to the public homepage. Your demo learning progress remains saved locally."
        confirmLabel="Sign Out"
        variant="destructive"
        onConfirm={handleConfirmLogout}
      />
    </>
  );
}

