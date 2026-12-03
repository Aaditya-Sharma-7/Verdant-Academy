"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { toast } from "sonner";
import {
  changePasswordApi,
  clearClientSessionCookie,
  getMeApi,
  loginApi,
  logoutApi,
  provisionAccountByAdmin,
  provisionInstructorApi,
  registerStudentApi,
  resolveDemoUserFromLogin,
  setClientSessionCookie,
} from "@/lib/services/auth.service";
import { submitInstructorApplicationApi } from "@/lib/services/instructorApplication.service";
import { useCurrency } from "@/providers/CurrencyProvider";
import { CURRENCY_STORAGE_KEY } from "@/lib/currency";
import type {
  DemoRole,
  DemoUser,
  InstructorApplicationRecord,
  UserRole,
} from "@/types";
import type { BecomeInstructorFormValues } from "@/validations";

const APPLICATIONS_STORAGE_KEY = "verdant_demo_instructor_apps_v1";

interface AuthContextValue {
  user: DemoUser | null;
  isLoading: boolean;
  pendingVerificationEmail: string | null;
  instructorApplications: InstructorApplicationRecord[];
  loginWithCredentials: (options: {
    email: string;
    password: string;
    role?: UserRole;
    rememberMe?: boolean;
  }) => Promise<DemoUser>;
  loginDemo: (options: {
    email: string;
    role?: DemoRole;
    rememberMe?: boolean;
  }) => DemoUser;
  registerDemo: (
    fullName: string,
    email: string,
    password?: string,
    country?: string
  ) => Promise<DemoUser>;
  changePassword: (
    newPassword: string,
    currentPassword?: string
  ) => Promise<DemoUser>;
  provisionUserByAdmin: (options: {
    fullName: string;
    email: string;
    tempPassword: string;
    role: "instructor" | "admin";
  }) => Promise<DemoUser>;
  verifyPendingEmail: () => void;
  logoutDemo: () => Promise<void>;
  submitInstructorApplication: (
    values: BecomeInstructorFormValues,
    profileImageName?: string
  ) => Promise<InstructorApplicationRecord>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setCurrency } = useCurrency();
  const setCurrencyRef = React.useRef(setCurrency);
  useEffect(() => {
    setCurrencyRef.current = setCurrency;
  }, [setCurrency]);
  const [user, setUser] = useState<DemoUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<
    string | null
  >(null);
  const [instructorApplications, setInstructorApplications] = useState<
    InstructorApplicationRecord[]
  >([]);

  // 1. Initial session verification via backend GET /api/v1/auth/me
  useEffect(() => {
    let isMounted = true;

    async function checkActiveSession() {
      // Load persisted mock applications (client-only)
      try {
        const rawApps = localStorage.getItem(APPLICATIONS_STORAGE_KEY);
        if (rawApps && isMounted) {
          const parsed = JSON.parse(rawApps);
          if (Array.isArray(parsed)) {
            setInstructorApplications(parsed);
          }
        }
      } catch {
        // Ignore localStorage read errors
      }

      try {
        const sessionData = await getMeApi();
        if (isMounted) {
          if (sessionData?.user) {
            setUser(sessionData.user);
            setClientSessionCookie(sessionData.user);
            const savedCountry = sessionData.user.country?.trim().toUpperCase();
            if (
              savedCountry &&
              typeof window !== "undefined" &&
              !localStorage.getItem(CURRENCY_STORAGE_KEY)
            ) {
              setCurrencyRef.current(savedCountry === "IN" ? "INR" : "USD");
            }
          } else {
            setUser(null);
          }
        }
      } catch {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    checkActiveSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Real Backend Login
  const loginWithCredentials = useCallback(
    async (options: {
      email: string;
      password: string;
      role?: UserRole;
      rememberMe?: boolean;
    }) => {
      try {
        const result = await loginApi({
          email: options.email,
          password: options.password,
          expectedRole: options.role,
        });

        const authUser = result.user;
        if (options.rememberMe !== undefined) {
          authUser.rememberMe = options.rememberMe;
        }

        setUser(authUser);
        setClientSessionCookie(authUser);
        setPendingVerificationEmail(null);
        const savedCountry = authUser.country?.trim().toUpperCase();
        if (savedCountry) {
          setCurrency(savedCountry === "IN" ? "INR" : "USD");
        }
        toast.success(`Signed in as ${authUser.name} (${authUser.role})`);
        return authUser;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Authentication failed.";
        toast.error(msg);
        throw err;
      }
    },
    [setCurrency]
  );

  // Fallback demo login helper
  const loginDemo = useCallback(
    (options: { email: string; role?: DemoRole; rememberMe?: boolean }) => {
      const demoUser = resolveDemoUserFromLogin(
        options.email,
        options.role,
        options.rememberMe
      );
      setUser(demoUser);
      setPendingVerificationEmail(null);
      toast.success(`Signed in as ${demoUser.name} (${demoUser.role})`);
      return demoUser;
    },
    []
  );

  // 3. Real Backend Student Registration
  const registerDemo = useCallback(
    async (
      fullName: string,
      email: string,
      password?: string,
      country?: string
    ) => {
      try {
        const result = await registerStudentApi({
          name: fullName,
          email,
          password,
          country,
        });

        setUser(result.user);
        setClientSessionCookie(result.user);
        setPendingVerificationEmail(result.user.email);
        const savedCountry =
          result.user.country?.trim().toUpperCase() ||
          country?.trim().toUpperCase();
        if (savedCountry) {
          setCurrency(savedCountry === "IN" ? "INR" : "USD");
        }
        toast.success("Student account registered successfully!");
        return result.user;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Registration failed.";
        toast.error(msg);
        throw err;
      }
    },
    [setCurrency]
  );

  // 4. Real Backend Password Change
  const changePassword = useCallback(
    async (newPassword: string, currentPassword?: string) => {
      if (!user) {
        throw new Error("No active session to update password.");
      }

      try {
        await changePasswordApi({
          currentPassword: currentPassword || "",
          newPassword,
        });

        const updated: DemoUser = {
          ...user,
          mustChangePassword: false,
        };

        setUser(updated);
        setClientSessionCookie(updated);
        toast.success("Password successfully updated!");
        return updated;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to change password.";
        toast.error(msg);
        throw err;
      }
    },
    [user]
  );

  // 5. Admin Provisioning
  const provisionUserByAdmin = useCallback(
    async (options: {
      fullName: string;
      email: string;
      tempPassword: string;
      role: "instructor" | "admin";
    }) => {
      if (!user || user.role !== "admin") {
        throw new Error("Unauthorized: Only an administrator can provision accounts.");
      }

      if (options.role === "instructor") {
        try {
          const res = await provisionInstructorApi({
            name: options.fullName,
            email: options.email,
            password: options.tempPassword,
          });
          toast.success(`Provisioned instructor account for ${options.fullName}`);
          return res.user;
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : "Failed to provision instructor.";
          toast.error(msg);
          throw err;
        }
      }

      // Admin account fallback provisioning
      const account = provisionAccountByAdmin(user, options);
      toast.success(`Provisioned ${options.role} account for ${options.fullName}`);
      const demoUser: DemoUser = {
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        avatar: account.avatar,
        emailVerified: account.emailVerified,
        mustChangePassword: account.mustChangePassword,
      };
      return demoUser;
    },
    [user]
  );

  const verifyPendingEmail = useCallback(() => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, emailVerified: true };
      setClientSessionCookie(updated);
      return updated;
    });
    setPendingVerificationEmail(null);
    toast.success("Email verified! Your learner account is ready.");
  }, []);

  // 6. Real Backend Logout
  const logoutDemo = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      clearClientSessionCookie();
    } finally {
      setUser(null);
      toast.info("Signed out of session");
    }
  }, []);

  const submitInstructorApplication = useCallback(
    async (
      values: BecomeInstructorFormValues,
      profileImageName?: string
    ): Promise<InstructorApplicationRecord> => {
      try {
        const app = await submitInstructorApplicationApi(
          values,
          profileImageName
        );
        const record: InstructorApplicationRecord = {
          id: app.id,
          fullName: app.fullName,
          email: app.email,
          phone: app.phone,
          professionalTitle: app.professionalTitle,
          experience: app.experience,
          skills: app.skills,
          shortBio: app.shortBio,
          whyTeach: app.whyTeach,
          profileImageName: app.profileImageName,
          status: app.status as InstructorApplicationRecord["status"],
          submittedAt: app.submittedAt,
          reviewNote: app.reviewNote,
        };
        setInstructorApplications((prev) => [record, ...prev]);
        toast.success("Instructor application submitted successfully!");
        return record;
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to submit instructor application";
        toast.error(msg);
        throw err;
      }
    },
    [setCurrency]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        pendingVerificationEmail,
        instructorApplications,
        loginWithCredentials,
        loginDemo,
        registerDemo,
        changePassword,
        provisionUserByAdmin,
        verifyPendingEmail,
        logoutDemo,
        submitInstructorApplication,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
