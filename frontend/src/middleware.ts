import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

interface ClientSessionData {
  userId?: string;
  email?: string;
  role?: string;
  name?: string;
  emailVerified?: boolean;
  mustChangePassword?: boolean;
  exp?: number;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Real backend HttpOnly session cookie
  const sessionToken = request.cookies.get("verdant_session")?.value;
  const hasSession = Boolean(sessionToken);

  // Companion non-sensitive routing metadata cookie
  const clientSessionRaw = request.cookies.get("verdant_client_session")?.value;
  let clientSession: ClientSessionData | null = null;

  if (clientSessionRaw) {
    try {
      clientSession = JSON.parse(decodeURIComponent(clientSessionRaw));
      if (clientSession?.exp && clientSession.exp < Date.now()) {
        clientSession = null;
      }
    } catch {
      clientSession = null;
    }
  }

  // 1. Unauthenticated Access Protection
  if (!hasSession) {
    // Protected Admin routes (except admin login page itself)
    if (pathname.startsWith("/admin")) {
      if (pathname === "/admin/login") {
        return NextResponse.next();
      }
      return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
    }

    // Protected Instructor routes (404 when unauthenticated)
    if (pathname.startsWith("/instructor")) {
      return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
    }

    // Protected Student routes
    if (pathname.startsWith("/student")) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("role", "student");
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  // 2. Authenticated Session Routing & Role Protection
  const role = clientSession?.role;

  // Protect Admin Area against non-admin authenticated roles
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") {
      if (role === "admin") {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      }
      return NextResponse.next();
    }

    if (role !== "admin") {
      return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
    }

    if (pathname === "/admin") {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }

    return NextResponse.next();
  }

  // Protect Instructor Area against non-instructor authenticated roles
  if (pathname.startsWith("/instructor")) {
    if (role !== "instructor") {
      return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
    }

    if (pathname === "/instructor") {
      return NextResponse.redirect(new URL("/instructor/dashboard", request.url));
    }

    // Instructor onboarding: force temporary password change on first login
    if (pathname === "/instructor/change-password") {
      return NextResponse.next();
    }

    if (clientSession?.mustChangePassword) {
      return NextResponse.redirect(
        new URL("/instructor/change-password", request.url)
      );
    }

    return NextResponse.next();
  }

  // Protect Student Area against known non-student authenticated roles & unverified students
  if (pathname.startsWith("/student")) {
    if (role && role !== "student") {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("role", "student");
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Keep students blocked from protected dashboard pages until email verification succeeds
    if (clientSession && clientSession.role === "student" && clientSession.emailVerified === false) {
      const verifyUrl = new URL("/verify-email", request.url);
      if (clientSession.email) {
        verifyUrl.searchParams.set("email", clientSession.email);
      }
      return NextResponse.redirect(verifyUrl);
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/instructor/:path*",
    "/student/:path*",
    "/login",
  ],
};
