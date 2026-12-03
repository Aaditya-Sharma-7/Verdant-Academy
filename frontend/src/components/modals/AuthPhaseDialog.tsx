"use client";

import Link from "next/link";
import { GraduationCap, Lock, ShoppingBag, UserPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStore, type AuthNoticeMode } from "@/context/StoreContext";

const MODE_CONTENT: Record<
  AuthNoticeMode,
  {
    badge: string;
    title: string;
    description: string;
    icon: React.ReactNode;
    primaryLabel: string;
    primaryHref: string;
  }
> = {
  login: {
    badge: "Sign In Required",
    title: "Sign in to add courses to your cart",
    description:
      "Please sign in or create a learner account to add courses to your cart and proceed to checkout.",
    icon: <Lock className="h-5 w-5 text-[#6B8F71]" />,
    primaryLabel: "Log In",
    primaryHref: "/login",
  },
  register: {
    badge: "Phase 3 Preview · Create Account",
    title: "Create Your Free Learner Account",
    description:
      "Registration (`/register`) and the Student Learning Dashboard are scheduled for Phase 3–4. Right now you can browse all courses, preview lessons, and save items to your cart and wishlist.",
    icon: <UserPlus className="h-5 w-5 text-[#6B8F71]" />,
    primaryLabel: "Browse All Courses",
    primaryHref: "/courses",
  },
  instructor: {
    badge: "Phase 3 Preview · Teach With Us",
    title: "Become an Instructor on Verdant",
    description:
      "The dedicated Instructor Application form (`/become-instructor`) arrives in Phase 3, followed by the Instructor Studio in Phase 5. Want to inquire early? Reach out through our Contact page.",
    icon: <GraduationCap className="h-5 w-5 text-[#6B8F71]" />,
    primaryLabel: "Contact Instructor Team",
    primaryHref: "/contact",
  },
  checkout: {
    badge: "Phase 4 Preview · Simulated Checkout",
    title: "Demo Checkout Ready Next Phase",
    description:
      "Your selected courses and coupon discounts are safely stored in your local cart. The full simulated checkout and Student Learning Interface arrive in Phase 4.",
    icon: <ShoppingBag className="h-5 w-5 text-[#6B8F71]" />,
    primaryLabel: "Continue Browsing",
    primaryHref: "/courses",
  },
};

export function AuthPhaseDialog() {
  const { authNoticeMode, closeAuthNotice } = useStore();
  if (!authNoticeMode) return null;

  const content = MODE_CONTENT[authNoticeMode];

  return (
    <Dialog open={Boolean(authNoticeMode)} onOpenChange={(open) => !open && closeAuthNotice()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="space-y-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D5E1D7] bg-[#EEF3EE]">
            {content.icon}
          </div>
          <div>
            <Badge className="mb-2">{content.badge}</Badge>
            <DialogTitle>{content.title}</DialogTitle>
          </div>
          <DialogDescription className="leading-relaxed">
            {content.description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={closeAuthNotice}>
            Cancel
          </Button>
          {authNoticeMode === "login" && (
            <Button asChild variant="secondary" onClick={closeAuthNotice}>
              <Link href="/register">Create Account</Link>
            </Button>
          )}
          <Button asChild onClick={closeAuthNotice}>
            <Link href={content.primaryHref}>{content.primaryLabel}</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

