"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  X,
  ArrowRight,
  BookOpen,
  FolderKanban,
  UserCheck,
  ChevronDown,
  LogOut,
  User,
} from "lucide-react";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SearchBar } from "@/components/common/SearchBar";
import { useStore } from "@/context/StoreContext";
import { useAuth } from "@/providers/AuthProvider";
import { useCurrency } from "@/providers/CurrencyProvider";
import { SITE_CONFIG } from "@/config/site";
import { COURSES } from "@/data/courses";
import { CATEGORIES } from "@/data/categories";
import { INSTRUCTORS } from "@/data/instructors";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/common/ThemeToggle";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { wishlistIds, cartIds, openDrawer } = useStore();
  const { user, logoutDemo } = useAuth();
  const { formatPrice } = useCurrency();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const quickResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const courses = !q
      ? COURSES.slice(0, 4)
      : COURSES.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.instructorName.toLowerCase().includes(q) ||
            c.categoryName.toLowerCase().includes(q) ||
            c.tags.some((t) => t.toLowerCase().includes(q))
        ).slice(0, 4);

    const categories = !q
      ? []
      : CATEGORIES.filter(
          (cat) =>
            cat.name.toLowerCase().includes(q) ||
            cat.featuredTopics.some((t) => t.toLowerCase().includes(q))
        ).slice(0, 3);

    const instructors = !q
      ? []
      : INSTRUCTORS.filter(
          (inst) =>
            inst.name.toLowerCase().includes(q) ||
            inst.title.toLowerCase().includes(q) ||
            inst.specialty.toLowerCase().includes(q)
        ).slice(0, 3);

    return { courses, categories, instructors };
  }, [searchQuery]);

  const handleSearchSubmit = () => {
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    if (trimmed) {
      router.push(`/courses?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/courses");
    }
  };

  const hasAnyMatches =
    quickResults.courses.length > 0 ||
    quickResults.categories.length > 0 ||
    quickResults.instructors.length > 0;

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[#E5E7EB] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {SITE_CONFIG.navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-[8px] px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-[#EEF3EE] text-[#3B5941]"
                      : "text-[#374151] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search courses, categories, and instructors"
              className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[#374151] transition-colors hover:bg-[#F3F4F6] hover:text-[#1F2937]"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                openDrawer("wishlist");
              }}
              aria-label={`Open wishlist (${wishlistIds.length} saved)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-[8px] text-[#374151] transition-colors hover:bg-[#F3F4F6] hover:text-[#1F2937]"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistIds.length > 0 && (
                <span className="pointer-events-none absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6B8F71] px-1 text-[10px] font-semibold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                openDrawer("cart");
              }}
              aria-label={`Open cart (${cartIds.length} items)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-[8px] text-[#374151] transition-colors hover:bg-[#F3F4F6] hover:text-[#1F2937]"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {cartIds.length > 0 && (
                <span className="pointer-events-none absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#374151] px-1 text-[10px] font-semibold text-white">
                  {cartIds.length}
                </span>
              )}
            </button>

            <ThemeToggle />

            <div className="hidden sm:flex items-center gap-2 pl-1">
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-2 pl-2">
                      <Image
                        src={user.avatar}
                        alt={user.name}
                        width={24}
                        height={24}
                        className="h-6 w-6 rounded-full border border-[#D5E1D7] object-cover"
                      />
                      <span className="max-w-[110px] truncate">{user.name}</span>
                      <Badge className="px-1.5 py-0 text-[10px] capitalize">
                        {user.role}
                      </Badge>
                      <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="px-2.5 py-2">
                      <p className="text-sm font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        {user.email}
                      </p>
                    </div>
                    <DropdownMenuSeparator />
                    {user.role === "student" && (
                      <>
                        <DropdownMenuItem asChild>
                          <Link href="/student/dashboard">
                            <BookOpen className="h-4 w-4 text-[#6B8F71] dark:text-[#8EB495]" />
                            Student Dashboard
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href="/student/profile">
                            <User className="h-4 w-4 text-[#6B8F71] dark:text-[#8EB495]" />
                            My Profile
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    {user.role === "instructor" && (
                      <>
                        <DropdownMenuItem asChild>
                          <Link href="/instructor/dashboard">
                            <BookOpen className="h-4 w-4 text-[#6B8F71] dark:text-[#8EB495]" />
                            Instructor Dashboard
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href="/instructor/profile">
                            <User className="h-4 w-4 text-[#6B8F71] dark:text-[#8EB495]" />
                            Instructor Profile
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    {user.role === "admin" && (
                      <DropdownMenuItem asChild>
                        <Link href="/admin/dashboard">
                          <BookOpen className="h-4 w-4 text-[#6B8F71] dark:text-[#8EB495]" />
                          Admin Dashboard
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => {
                        logoutDemo();
                        router.push("/");
                      }}
                      className="text-[#DC2626] dark:text-[#F87171] focus:bg-[#FEF2F2] dark:focus:bg-[#381A1A] focus:text-[#DC2626] dark:focus:text-[#F87171]"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/login">Login</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href="/register">Get Started</Link>
                  </Button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open mobile menu"
              className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E7EB] text-[#374151] transition-colors hover:bg-[#F9FAF9] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1F2937]/40 backdrop-blur-[2px] lg:hidden" />
          <DialogPrimitive.Content
            aria-label="Mobile menu"
            className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[#E5E7EB] bg-white p-5 shadow-xl focus:outline-none lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
              <BrandLogo />
              <DialogPrimitive.Close
                aria-label="Close mobile menu"
                className="rounded-[6px] p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <nav aria-label="Mobile navigation" className="mt-5 flex flex-1 flex-col gap-1">
              {SITE_CONFIG.navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-[8px] px-3.5 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-[#EEF3EE] text-[#3B5941]"
                        : "text-[#374151] hover:bg-[#F9FAF9]"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/faq"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-[8px] px-3.5 py-2.5 text-sm font-medium transition-colors",
                  isActive("/faq")
                    ? "bg-[#EEF3EE] text-[#3B5941]"
                    : "text-[#374151] hover:bg-[#F9FAF9]"
                )}
              >
                FAQ
              </Link>
            </nav>

            <div className="flex items-center justify-between border-t border-[#E5E7EB] py-3">
              <span className="text-sm font-medium text-[#374151]">Theme</span>
              <ThemeToggle showLabel />
            </div>

            <div className="space-y-2.5 border-t border-[#E5E7EB] pt-4">
              {user ? (
                <>
                  <div className="rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] p-3 text-xs">
                    <p className="font-semibold text-[#1F2937]">{user.name}</p>
                    <p className="text-[#4B6B50] capitalize">
                      Role: {user.role}
                    </p>
                  </div>
                  {user.role === "student" && (
                    <Button
                      asChild
                      className="w-full"
                      onClick={() => setMobileOpen(false)}
                    >
                      <Link href="/student/dashboard">Student Dashboard</Link>
                    </Button>
                  )}
                  {user.role === "instructor" && (
                    <Button
                      asChild
                      className="w-full"
                      onClick={() => setMobileOpen(false)}
                    >
                      <Link href="/instructor/dashboard">Instructor Dashboard</Link>
                    </Button>
                  )}
                  {user.role === "admin" && (
                    <Button
                      asChild
                      className="w-full"
                      onClick={() => setMobileOpen(false)}
                    >
                      <Link href="/admin/dashboard">Admin Dashboard</Link>
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="w-full text-[#DC2626]"
                    onClick={() => {
                      setMobileOpen(false);
                      logoutDemo();
                      router.push("/");
                    }}
                  >
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    asChild
                    variant="outline"
                    className="w-full"
                    onClick={() => setMobileOpen(false)}
                  >
                    <Link href="/login">Login</Link>
                  </Button>
                  <Button
                    asChild
                    className="w-full"
                    onClick={() => setMobileOpen(false)}
                  >
                    <Link href="/register">Get Started</Link>
                  </Button>
                </>
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Global Quick Search Dialog (Courses, Categories & Instructors) */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Search Verdant Academy</DialogTitle>
            <DialogDescription>
              Find courses, learning categories, or expert instructors.
            </DialogDescription>
          </DialogHeader>

          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSubmit={handleSearchSubmit}
            placeholder="Search Next.js, TypeScript, Design Systems, Elena Vance..."
            ariaLabel="Quick global search"
          />

          <div className="max-h-72 space-y-4 overflow-y-auto pr-1">
            {!hasAnyMatches ? (
              <p className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-4 text-center text-sm text-[#6B7280]">
                No courses, categories, or instructors matched &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              <>
                {quickResults.courses.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      {searchQuery.trim() ? "Courses" : "Popular Courses"}
                    </p>
                    <div className="divide-y divide-[#E5E7EB] rounded-[8px] border border-[#E5E7EB]">
                      {quickResults.courses.map((course) => (
                        <Link
                          key={course.id}
                          href={`/courses/${course.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between gap-3 p-3 transition-colors hover:bg-[#F9FAF9]"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF3EE] text-[#6B8F71]">
                              <BookOpen className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[#1F2937]">
                                {course.title}
                              </p>
                              <p className="truncate text-xs text-[#6B7280]">
                                {course.instructorName} · {course.categoryName}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-[#374151]">
                            {formatPrice(course.price)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {quickResults.categories.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      Categories
                    </p>
                    <div className="divide-y divide-[#E5E7EB] rounded-[8px] border border-[#E5E7EB]">
                      {quickResults.categories.map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/categories/${cat.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between gap-3 p-3 transition-colors hover:bg-[#F9FAF9]"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#F3F4F6] text-[#374151]">
                              <FolderKanban className="h-4 w-4 text-[#6B8F71]" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[#1F2937]">
                                {cat.name}
                              </p>
                              <p className="truncate text-xs text-[#6B7280]">
                                {cat.description}
                              </p>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {quickResults.instructors.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      Instructors
                    </p>
                    <div className="divide-y divide-[#E5E7EB] rounded-[8px] border border-[#E5E7EB]">
                      {quickResults.instructors.map((inst) => (
                        <Link
                          key={inst.id}
                          href={`/instructors/${inst.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-3 transition-colors hover:bg-[#F9FAF9]"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF3EE] text-[#6B8F71]">
                            <UserCheck className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#1F2937]">
                              {inst.name}
                            </p>
                            <p className="truncate text-xs text-[#6B7280]">
                              {inst.title} · {inst.specialty}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSearchSubmit} size="sm">
              View All Matching Courses
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
