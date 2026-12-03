"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreditCard, KeyRound, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { useAuth } from "@/providers/AuthProvider";
import { useInstructor } from "@/providers/InstructorProvider";
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from "@/validations";

export function InstructorSettingsView() {
  const { user, changePassword } = useAuth();
  const { preferences, updatePreferences } = useInstructor();
  const [payoutLabel, setPayoutLabel] = useState(preferences.payoutMethodLabel);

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

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
          Instructor Settings
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Configure account preferences, notifications, payout demo details, and profile visibility.
        </p>
      </div>

      {/* Account Settings */}
      <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-[#1F2937]">
          <Shield className="h-4 w-4 text-[#6B8F71]" />
          Account Settings
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-3.5">
            <dt className="text-xs text-[#6B7280]">Account Email</dt>
            <dd className="mt-1 font-medium text-[#1F2937]">
              {user?.email ?? "instructor@example.com"}
            </dd>
          </div>
          <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-3.5">
            <dt className="text-xs text-[#6B7280]">Role</dt>
            <dd className="mt-1 font-medium capitalize text-[#3B5941]">
              {user?.role ?? "instructor"}
            </dd>
          </div>
          <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-3.5">
            <dt className="text-xs text-[#6B7280]">Instructor Tier</dt>
            <dd className="mt-1 font-medium text-[#16A34A]">Verified Partner</dd>
          </div>
        </dl>
      </section>

      {/* Password UI */}
      <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-[#1F2937]">
          <KeyRound className="h-4 w-4 text-[#6B8F71]" />
          Password UI (Demo Only)
        </div>
        <form
          onSubmit={handleSubmit(onPasswordSubmit)}
          className="mt-4 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="iset-curr">Current Password</Label>
              <PasswordInput
                id="iset-curr"
                placeholder="Demo@1234"
                {...register("currentPassword")}
              />
              {errors.currentPassword && (
                <p className="text-xs text-[#DC2626]">
                  {errors.currentPassword.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="iset-new">New Password</Label>
              <PasswordInput
                id="iset-new"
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
              <Label htmlFor="iset-conf">Confirm Password</Label>
              <PasswordInput
                id="iset-conf"
                placeholder="Confirm password"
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
              Update Demo Password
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
                key: "newEnrollments",
                label: "New student enrollment alerts",
                desc: "Notify when a learner enrolls in one of your courses.",
              },
              {
                key: "newReviews",
                label: "New course review notifications",
                desc: "Get notified when a student posts a rating or comment.",
              },
              {
                key: "payoutUpdates",
                label: "Payout & clearing notifications",
                desc: "Updates when simulated payout requests change status.",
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

      {/* Payment Information Demo UI */}
      <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-semibold text-[#1F2937]">
          <CreditCard className="h-4 w-4 text-[#6B8F71]" />
          Payment Information (Demo UI)
        </div>
        <p className="text-xs text-[#6B7280]">
          Non-sensitive display label used in simulated payout requests. Do not enter real bank account numbers.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={payoutLabel}
            onChange={(e) => setPayoutLabel(e.target.value)}
            aria-label="Demo payout destination label"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              updatePreferences({ payoutMethodLabel: payoutLabel.trim() })
            }
          >
            Save Demo Label
          </Button>
        </div>
      </section>

      {/* Profile Visibility */}
      <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#1F2937]">
          Profile Visibility
        </h2>
        <div className="space-y-3">
          {(
            [
              {
                key: "publicProfileVisible",
                label: "List my profile in the public Instructors directory",
                desc: "Allows prospective students to view your bio and courses.",
              },
              {
                key: "showStudentCounts",
                label: "Display total enrolled student counts publicly",
                desc: "Shows aggregate learner counts on your instructor profile.",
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
    </div>
  );
}

