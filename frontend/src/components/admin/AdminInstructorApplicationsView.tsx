"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { useAdmin } from "@/providers/AdminProvider";
import type { AdminInstructorApplication } from "@/types";

const ITEMS_PER_PAGE = 6;

export function AdminInstructorApplicationsView() {
  const { applications, approveApplication, rejectApplication } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [viewingApp, setViewingApp] = useState<AdminInstructorApplication | null>(null);
  const [appToApprove, setAppToApprove] = useState<AdminInstructorApplication | null>(null);
  const [appToReject, setAppToReject] = useState<AdminInstructorApplication | null>(null);
  const [rejectionNote, setRejectionNote] = useState("");

  // Admin-controlled Instructor Password Setup States
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [approvalNote, setApprovalNote] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const openApproveModal = (app: AdminInstructorApplication) => {
    setAppToApprove(app);
    setPassword("");
    setConfirmPassword("");
    setApprovalNote("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setPasswordError(null);
  };

  const handleApproveWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appToApprove || isApproving) return;

    if (!password) {
      setPasswordError("Password is required to approve instructor application.");
      return;
    }
    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters long.");
      return;
    }
    if (password.length > 128) {
      setPasswordError("Password cannot exceed 128 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setPasswordError(null);
    setIsApproving(true);
    try {
      await approveApplication(appToApprove.id, {
        password,
        confirmPassword,
        note: approvalNote.trim() || undefined,
      });
      setAppToApprove(null);
      setPassword("");
      setConfirmPassword("");
      setApprovalNote("");
      setShowPassword(false);
      setShowConfirmPassword(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to approve instructor application.";
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setIsApproving(false);
    }
  };

  const filtered = useMemo(() => {
    return applications.filter((app) => {
      const matchSearch =
        app.fullName.toLowerCase().includes(search.toLowerCase()) ||
        app.email.toLowerCase().includes(search.toLowerCase()) ||
        app.professionalTitle.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || app.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [applications, search, statusFilter]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1;
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Instructor Applications</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Vetting pipeline for teaching applications submitted via public platform onboarding.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {applications.filter((a) => a.status === "Pending Review").length} Pending Review
          </Badge>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col flex-wrap gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search applicants, roles, emails..."
            className="h-9 pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-medium">Status:</span>
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 min-w-[145px] text-xs">
                <SelectValue placeholder="All Applications" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Applications</SelectItem>
                <SelectItem value="Pending Review">Pending Review</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
                <SelectItem value="Rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(search || statusFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setCurrentPage(1);
              }}
              className="h-9 text-xs text-[#6B7280]"
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {/* Applications List (SRS 16.6) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">Applicant</th>
                  <th className="px-4 py-3.5">Professional Title</th>
                  <th className="px-4 py-3.5">Experience</th>
                  <th className="px-4 py-3.5">Applied Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((app) => (
                  <tr key={app.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* Applicant Name + Email */}
                    <td className="px-4 py-3.5">
                      <div>
                        <p className="font-semibold text-[#1F2937]">{app.fullName}</p>
                        <p className="text-xs text-[#6B7280]">{app.email}</p>
                        {app.phone && (
                          <p className="text-[11px] text-[#9CA3AF]">{app.phone}</p>
                        )}
                      </div>
                    </td>

                    {/* Professional Title */}
                    <td className="max-w-[200px] truncate px-4 py-3.5 font-medium text-[#374151]">
                      {app.professionalTitle}
                    </td>

                    {/* Experience Summary */}
                    <td className="max-w-[220px] truncate px-4 py-3.5 text-xs text-[#6B7280]">
                      {app.experience}
                    </td>

                    {/* Application Date */}
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {app.submittedAt}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          app.status === "Approved"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : app.status === "Rejected"
                            ? "bg-[#FEF2F2] text-[#DC2626]"
                            : "bg-[#FEFCE8] text-[#CA8A04]"
                        }`}
                      >
                        {app.status === "Approved" && <Check className="h-3 w-3" />}
                        {app.status === "Rejected" && <X className="h-3 w-3" />}
                        {app.status === "Pending Review" && <Clock className="h-3 w-3" />}
                        {app.status}
                      </span>
                    </td>

                    {/* Actions: View, Approve, Reject with Confirmation Dialogs */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingApp(app)}
                          aria-label={`View application for ${app.fullName}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>

                        {app.status === "Pending Review" && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openApproveModal(app)}
                              aria-label={`Approve ${app.fullName}`}
                              className="h-8 w-8 p-0 text-[#16A34A] hover:bg-[#EEF3EE]"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setAppToReject(app);
                                setRejectionNote("");
                              }}
                              aria-label={`Reject ${app.fullName}`}
                              className="h-8 w-8 p-0 text-[#DC2626] hover:bg-[#FEF2F2]"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No Applications Found"
            description="No instructor applications matched your active search filters."
            actionLabel="Reset Search"
            onAction={() => {
              setSearch("");
              setStatusFilter("all");
              setCurrentPage(1);
            }}
          />
        )}

        {totalPages > 1 && (
          <div className="border-t border-[#E5E7EB] p-4">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>

      {/* View Full Application Details Modal (SRS 16.6) */}
      <Dialog open={Boolean(viewingApp)} onOpenChange={() => setViewingApp(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Instructor Application Dossier</DialogTitle>
            <DialogDescription>
              Applicant verification portfolio, credentials, and stated motivation.
            </DialogDescription>
          </DialogHeader>
          {viewingApp && (
            <div className="space-y-4 py-2 text-xs">
              <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-3">
                <div>
                  <h3 className="text-base font-bold text-[#1F2937]">{viewingApp.fullName}</h3>
                  <p className="font-medium text-[#4B6B50]">{viewingApp.professionalTitle}</p>
                  <p className="mt-1 text-[#6B7280]">{viewingApp.email} · {viewingApp.phone || "No phone provided"}</p>
                </div>
                <Badge
                  className={`${
                    viewingApp.status === "Approved"
                      ? "bg-[#EEF3EE] text-[#16A34A]"
                      : viewingApp.status === "Rejected"
                      ? "bg-[#FEF2F2] text-[#DC2626]"
                      : "bg-[#FEFCE8] text-[#CA8A04]"
                  }`}
                >
                  {viewingApp.status}
                </Badge>
              </div>

              <div>
                <span className="font-semibold text-[#374151]">Domain Skills & Specialties</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {viewingApp.skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="rounded-[6px] border border-[#D5E1D7] bg-[#EEF3EE] px-2 py-0.5 font-medium text-[#3B5941]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                <span className="font-semibold text-[#374151]">Industry & Teaching Experience</span>
                <p className="mt-1 leading-relaxed text-[#4B5563]">{viewingApp.experience}</p>
              </div>

              <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                <span className="font-semibold text-[#374151]">Professional Biography</span>
                <p className="mt-1 leading-relaxed text-[#4B5563]">{viewingApp.shortBio}</p>
              </div>

              <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                <span className="font-semibold text-[#374151]">Why Teach on Verdant Learning?</span>
                <p className="mt-1 leading-relaxed text-[#4B5563]">{viewingApp.whyTeach}</p>
              </div>

              {viewingApp.reviewNote && (
                <div className="rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] p-3">
                  <span className="font-semibold text-[#3B5941]">Administrative Review Note</span>
                  <p className="mt-0.5 text-[#374151]">{viewingApp.reviewNote}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="outline" onClick={() => setViewingApp(null)}>
              Close
            </Button>
            {viewingApp?.status === "Pending Review" && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="text-[#DC2626] hover:bg-[#FEF2F2]"
                  onClick={() => {
                    setAppToReject(viewingApp);
                    setViewingApp(null);
                  }}
                >
                  Reject Application
                </Button>
                <Button
                  onClick={() => {
                    const target = viewingApp;
                    setViewingApp(null);
                    openApproveModal(target);
                  }}
                >
                  Approve Application
                </Button>
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Password Setup & Approval Modal */}
      <Dialog
        open={Boolean(appToApprove)}
        onOpenChange={(open) => {
          if (!open && !isApproving) {
            setAppToApprove(null);
            setPassword("");
            setConfirmPassword("");
            setApprovalNote("");
            setPasswordError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D5E1D7] bg-[#EEF3EE] text-[#16A34A]">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-[#1F2937]">
                  Set Instructor Password & Approve
                </DialogTitle>
                <DialogDescription className="text-xs text-[#6B7280]">
                  Configure account credentials for the approved instructor.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {appToApprove && (
            <form onSubmit={handleApproveWithPassword} className="space-y-4 py-2">
              {/* Instructor Information Card */}
              <div className="rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#6B7280]">Applicant Name</span>
                  <span className="font-semibold text-[#1F2937]">{appToApprove.fullName}</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-[#6B7280]">Account Email</span>
                  <span className="font-medium text-[#1F2937]">{appToApprove.email}</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-[#6B7280]">Professional Title</span>
                  <span className="font-medium text-[#4B6B50]">{appToApprove.professionalTitle}</span>
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#374151]">
                  New Password <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    placeholder="Enter instructor password (min. 8 characters)"
                    disabled={isApproving}
                    className="h-9 pr-10 text-xs"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937]"
                    tabIndex={-1}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-[#6B7280]">Minimum 8 characters.</p>
              </div>

              {/* Confirm Password Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#374151]">
                  Confirm Password <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    placeholder="Confirm instructor password"
                    disabled={isApproving}
                    className="h-9 pr-10 text-xs"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937]"
                    tabIndex={-1}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Approval Note (Optional) */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#374151]">
                  Administrative Note (Optional)
                </label>
                <textarea
                  value={approvalNote}
                  onChange={(e) => setApprovalNote(e.target.value)}
                  placeholder="e.g. Approved with full teaching and course creation privileges."
                  rows={2}
                  disabled={isApproving}
                  className="w-full rounded-[8px] border border-[#E5E7EB] p-2 text-xs text-[#1F2937] placeholder-[#9CA3AF] focus:border-[#6B8F71] focus:outline-none"
                />
              </div>

              {/* Error Alert */}
              {passwordError && (
                <div className="flex items-center gap-2 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-xs text-[#DC2626]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <DialogFooter className="gap-2 sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setAppToApprove(null);
                    setPassword("");
                    setConfirmPassword("");
                    setApprovalNote("");
                    setPasswordError(null);
                  }}
                  disabled={isApproving}
                  className="h-9 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isApproving || !password || !confirmPassword}
                  className="h-9 gap-1.5 bg-[#16A34A] text-xs font-medium text-white hover:bg-[#15803D]"
                >
                  {isApproving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Setting Password & Approving...
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Set Password & Approve
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog: Reject (SRS 16.6) */}
      <Dialog open={Boolean(appToReject)} onOpenChange={() => setAppToReject(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Instructor Application</DialogTitle>
            <DialogDescription>
              State the reason for rejecting {appToReject?.fullName}&apos;s application.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <label className="text-xs font-semibold text-[#374151]">Rejection Reason Note</label>
            <textarea
              value={rejectionNote}
              onChange={(e) => setRejectionNote(e.target.value)}
              placeholder="e.g. Does not meet minimum teaching experience requirement (3+ years)."
              rows={3}
              className="w-full rounded-[8px] border border-[#E5E7EB] p-2.5 text-xs text-[#1F2937] focus:outline-none"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAppToReject(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (appToReject) {
                  rejectApplication(appToReject.id, rejectionNote);
                  setAppToReject(null);
                }
              }}
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

