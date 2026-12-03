"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { KeyRound, Shield, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { useAuth } from "@/providers/AuthProvider";
import { useStudent } from "@/providers/StudentProvider";
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from "@/validations";

export function StudentSettingsView() {
  const router = useRouter();
  const { user, logoutDemo, changePassword } = useAuth();
  const { preferences, updatePreferences } = useStudent();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onPasswordSubmit = async (values: ChangePasswordFormValues) => {
    try {
      await changePassword(values.newPassword, values.currentPassword);
      reset();
    } catch {
      // error is toasted in changePassword
    }
  };

  const handleConfirmDeleteAccount = () => {
    logoutDemo();
    toast.info("Demo account session cleared.");
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Manage your account preferences, notifications, and privacy settings.
        </p>
      </div>

      {/* Account Summary */}
      <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-[#1F2937]">
          <Shield className="h-4 w-4 text-[#6B8F71]" />
          Account Information
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-3.5">
            <dt className="text-xs text-[#6B7280]">Active Email</dt>
            <dd className="mt-1 font-medium text-[#1F2937]">
              {user?.email ?? "student@example.com"}
            </dd>
          </div>
          <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-3.5">
            <dt className="text-xs text-[#6B7280]">Role</dt>
            <dd className="mt-1 font-medium capitalize text-[#3B5941]">
              {user?.role ?? "student"}
            </dd>
          </div>
          <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-3.5">
            <dt className="text-xs text-[#6B7280]">Email Status</dt>
            <dd
              className={`mt-1 font-medium ${
                user?.emailVerified ? "text-[#16A34A]" : "text-[#D97706]"
              }`}
            >
              {user?.emailVerified ? "Verified" : "Pending Verification"}
            </dd>
          </div>
        </dl>
      </section>

      {/* Change Password UI */}
      <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-[#1F2937]">
          <KeyRound className="h-4 w-4 text-[#6B8F71]" />
          Change Password
        </div>
        <p className="mt-1 text-xs text-[#6B7280]">
          Update your account password securely.
        </p>

        <form
          onSubmit={handleSubmit(onPasswordSubmit)}
          className="mt-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="set-curr-pw">Current Password</Label>
              <PasswordInput
                id="set-curr-pw"
                placeholder="Current password"
                {...register("currentPassword")}
              />
              {errors.currentPassword && (
                <p className="text-xs text-[#DC2626]">
                  {errors.currentPassword.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-new-pw">New Password</Label>
              <PasswordInput
                id="set-new-pw"
                placeholder="At least 8 characters"
                {...register("newPassword")}
              />
              {errors.newPassword && (
                <p className="text-xs text-[#DC2626]">
                  {errors.newPassword.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-conf-pw">Confirm Password</Label>
              <PasswordInput
                id="set-conf-pw"
                placeholder="Confirm new password"
                {...register("confirmPassword")}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-[#DC2626]">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm">
              Update Password
            </Button>
          </div>
        </form>
      </section>

      {/* Notification Preferences */}
      <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#1F2937]">
          Notification Preferences
        </h2>
        <div className="space-y-3">
          {(
            [
              {
                key: "courseUpdates",
                label: "Course updates & instructor announcements",
                desc: "Receive notices when instructors publish new lessons or resources.",
              },
              {
                key: "weeklyDigest",
                label: "Weekly learning reminders",
                desc: "Gentle Monday summaries of your active study streak.",
              },
              {
                key: "promotions",
                label: "Seasonal course offers & coupons",
                desc: "Occasional updates on newly released tracks and discounts.",
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4"
            >
              <Checkbox
                checked={preferences[item.key]}
                onCheckedChange={(checked) =>
                  updatePreferences({ [item.key]: Boolean(checked) })
                }
                className="mt-0.5"
              />
              <div>
                <p className="text-sm font-medium text-[#1F2937]">
                  {item.label}
                </p>
                <p className="text-xs text-[#6B7280]">{item.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Privacy Preferences */}
      <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#1F2937]">
          Privacy Preferences
        </h2>
        <div className="space-y-3">
          {(
            [
              {
                key: "publicProfile",
                label: "Show my learner profile to course instructors",
                desc: "Allows instructors to see your name and bio in Q&A threads.",
              },
              {
                key: "showCertificates",
                label: "Enable verifiable certificate links",
                desc: "Allow sharing earned certificates via unique ID verification.",
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4"
            >
              <Checkbox
                checked={preferences[item.key]}
                onCheckedChange={(checked) =>
                  updatePreferences({ [item.key]: Boolean(checked) })
                }
                className="mt-0.5"
              />
              <div>
                <p className="text-sm font-medium text-[#1F2937]">
                  {item.label}
                </p>
                <p className="text-xs text-[#6B7280]">{item.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Delete Account Confirmation UI */}
      <section className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2]/50 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#DC2626]">
              Delete Demo Account
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Signs out your current demo session and returns you to the public site.
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </Button>
        </div>
      </section>

      <ConfirmationDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete demo student account?"
        description="This simulated action will sign out your demo session and return you to the homepage."
        confirmLabel="Confirm Delete"
        variant="destructive"
        onConfirm={handleConfirmDeleteAccount}
      />
    </div>
  );
}

