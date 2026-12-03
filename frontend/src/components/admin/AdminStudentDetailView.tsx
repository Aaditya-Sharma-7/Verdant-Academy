"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Edit2,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Receipt,
  Save,
  ShieldCheck,
  X,
} from "lucide-react";
import { AdminImage } from "@/components/admin/AdminImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { adminService, type BackendUser } from "@/lib/services/admin.service";
import { useAdmin } from "@/providers/AdminProvider";
import { formatPrice, formatShortDate, isDateExpired } from "@/lib/utils";

interface AdminStudentDetailViewProps {
  studentId: string;
}

export function AdminStudentDetailView({ studentId }: AdminStudentDetailViewProps) {
  const { refreshUsers } = useAdmin();

  const [student, setStudent] = useState<BackendUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Editable form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [targetPreparation, setTargetPreparation] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [bio, setBio] = useState("");
  const [status, setStatus] = useState<"active" | "suspended" | "deactivated">("active");
  const [isEmailVerified, setIsEmailVerified] = useState(false);

  const syncFormFields = useCallback((u: BackendUser) => {
    setName(u.name || "");
    setEmail(u.email || "");
    setPhone(u.phone || "");
    setTargetPreparation(u.targetPreparation || "");
    setLocation(u.location || "");
    setWebsite(u.website || "");
    setBio(u.bio || "");
    setStatus(u.status || "active");
    setIsEmailVerified(Boolean(u.isEmailVerified));
  }, []);

  const loadStudent = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const user = await adminService.fetchAdminUserById(studentId);
      setStudent(user);
      syncFormFields(user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load student details.");
    } finally {
      setLoading(false);
    }
  }, [studentId, syncFormFields]);

  useEffect(() => {
    let active = true;
    adminService
      .fetchAdminUserById(studentId)
      .then((user) => {
        if (!active) return;
        setStudent(user);
        syncFormFields(user);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load student details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentId, syncFormFields]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    if (!name.trim() || name.trim().length < 2) {
      toast.error("Full name must be at least 2 characters.");
      return;
    }
    if (!email.trim()) {
      toast.error("Email address is required.");
      return;
    }

    try {
      setSaving(true);
      const updated = await adminService.updateAdminUser(student._id, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        targetPreparation: targetPreparation.trim(),
        location: location.trim(),
        website: website.trim(),
        bio: bio.trim(),
        status,
        isEmailVerified,
      });
      setStudent(updated);
      syncFormFields(updated);
      setEditing(false);
      await refreshUsers();
      toast.success("Student details updated successfully.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update student details.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center rounded-[12px] border border-[#E5E7EB] bg-white p-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#6B8F71]" />
        <p className="mt-3 text-sm text-[#6B7280]">Loading complete student record...</p>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-4 rounded-[12px] border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
        <p>{error || "Student record not found."}</p>
        <div className="flex justify-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/students">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Students
            </Link>
          </Button>
          <Button variant="outline" size="sm" onClick={loadStudent}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const enrolledCourses = student.enrolledCourses || [];
  const orders = student.orders || [];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Top Navigation & Actions */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/students">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Students Directory
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl">
              Student Profile &amp; Academic Record
            </h1>
            <p className="text-xs text-[#6B7280]">
              Database ID: <span className="font-mono">{student._id}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!editing ? (
            <Button onClick={() => setEditing(true)} size="sm">
              <Edit2 className="mr-1.5 h-4 w-4" />
              Edit Student Details
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                syncFormFields(student);
                setEditing(false);
              }}
              disabled={saving}
            >
              <X className="mr-1.5 h-4 w-4" />
              Cancel
            </Button>
          )}
        </div>
      </div>

      {/* Overview Header Card */}
      <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <AdminImage
              src={student.avatar || "/students/student-1.svg"}
              alt={student.name}
              width={72}
              height={72}
              fallbackType="avatar"
              className="h-18 w-18 rounded-full border-2 border-[#D5E1D7] bg-[#EEF3EE] object-cover"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-[#1F2937]">{student.name}</h2>
                {student.isEmailVerified && (
                  <span
                    title="Email Verified"
                    className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#2563EB]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 fill-[#2563EB] text-white" />
                    Verified
                  </span>
                )}
                <Badge
                  className={`text-[11px] capitalize ${
                    student.status === "active"
                      ? "bg-[#EEF3EE] text-[#16A34A]"
                      : "bg-[#FEF2F2] text-[#DC2626]"
                  }`}
                >
                  {student.status}
                </Badge>
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[#6B7280]">
                <Mail className="h-3.5 w-3.5 text-[#6B8F71]" />
                {student.email}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#6B7280]">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3EE] px-2.5 py-0.5 font-medium text-[#2D5A34]">
                  <GraduationCap className="h-3.5 w-3.5 text-[#4B6B50]" />
                  Preparing for: {student.targetPreparation || "General Learning"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-[#6B8F71]" />
                  {student.phone || "No phone"}
                </span>
                {student.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#6B8F71]" />
                    {student.location}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center sm:min-w-[280px]">
            <div className="rounded-[8px] bg-[#F9FAF9] p-3">
              <p className="text-[11px] text-[#6B7280]">Enrolled</p>
              <p className="mt-0.5 text-base font-bold text-[#1F2937]">
                {student.enrolledCoursesCount ?? enrolledCourses.length}
              </p>
            </div>
            <div className="rounded-[8px] bg-[#F9FAF9] p-3">
              <p className="text-[11px] text-[#6B7280]">Total Spent</p>
              <p className="mt-0.5 text-base font-bold text-[#1F2937]">
                {formatPrice(student.totalSpent || 0)}
              </p>
            </div>
            <div className="rounded-[8px] bg-[#F9FAF9] p-3">
              <p className="text-[11px] text-[#6B7280]">Sessions</p>
              <p className="mt-0.5 text-base font-bold text-[#1F2937]">
                {student.activeSessionsCount ?? 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Details / Edit Form */}
      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
          <div>
            <h3 className="text-base font-semibold text-[#1F2937]">
              Personal &amp; Account Details
            </h3>
            <p className="text-xs text-[#6B7280]">
              Registered on {formatShortDate(student.createdAt)}
            </p>
          </div>
          {editing && (
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-4 w-4" />
              )}
              Save Changes
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="adm-stu-name">Full Name</Label>
            <Input
              id="adm-stu-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!editing}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="adm-stu-email">Email Address</Label>
            <Input
              id="adm-stu-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!editing}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="adm-stu-phone">Phone Number</Label>
            <Input
              id="adm-stu-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Not provided"
              disabled={!editing}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="adm-stu-prep">Preparing For / Career Goal</Label>
            <Input
              id="adm-stu-prep"
              value={targetPreparation}
              onChange={(e) => setTargetPreparation(e.target.value)}
              placeholder="e.g. Fullstack Developer, Data Science"
              disabled={!editing}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="adm-stu-location">Location</Label>
            <Input
              id="adm-stu-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, Country"
              disabled={!editing}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="adm-stu-website">Website / Portfolio</Label>
            <Input
              id="adm-stu-website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://..."
              disabled={!editing}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Account Status</Label>
            <Select
              value={status}
              onValueChange={(val) =>
                setStatus(val as "active" | "suspended" | "deactivated")
              }
              disabled={!editing}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="deactivated">Deactivated</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Email Verification</Label>
            <Select
              value={isEmailVerified ? "verified" : "unverified"}
              onValueChange={(val) => setIsEmailVerified(val === "verified")}
              disabled={!editing}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="unverified">Unverified</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="adm-stu-bio">Bio</Label>
          <Textarea
            id="adm-stu-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Student bio..."
            disabled={!editing}
          />
        </div>

        {editing && (
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                syncFormFields(student);
                setEditing(false);
              }}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-4 w-4" />
              )}
              Save Student Changes
            </Button>
          </div>
        )}
      </form>

      {/* Enrolled Courses Section with Enrollment & Expiry Dates */}
      <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#1F2937]">
            <BookOpen className="h-4 w-4 text-[#6B8F71]" />
            Enrolled Courses &amp; Access Validity ({enrolledCourses.length})
          </h3>
        </div>

        {enrolledCourses.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Enrolled On</th>
                  <th className="px-4 py-3">Course Start</th>
                  <th className="px-4 py-3">Expires On</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {enrolledCourses.map((c) => {
                  const expired = isDateExpired(c.expiresAt);
                  return (
                    <tr key={c.id} className="hover:bg-[#F9FAF9]/75">
                      <td className="px-4 py-3 font-semibold text-[#1F2937]">
                        {c.title}
                      </td>
                      <td className="px-4 py-3 text-[#6B7280]">
                        {formatShortDate(c.enrolledAt)}
                      </td>
                      <td className="px-4 py-3 text-[#6B7280]">
                        {formatShortDate(c.startDate)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            expired ? "text-[#DC2626]" : "text-[#1F2937]"
                          }`}
                        >
                          <Calendar className="h-3.5 w-3.5 text-[#6B8F71]" />
                          {formatShortDate(c.expiresAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#1F2937]">
                        {c.progressPercent ?? 0}%
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge
                          className={
                            expired
                              ? "bg-[#FEF2F2] text-[#DC2626]"
                              : c.status === "completed"
                              ? "bg-[#EEF3EE] text-[#16A34A]"
                              : "bg-[#EEF3EE] text-[#2D5A34]"
                          }
                        >
                          {expired ? "Expired" : c.status || "Active"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[#6B7280]">No enrolled courses recorded yet.</p>
        )}
      </div>

      {/* Order History Section */}
      <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#1F2937]">
            <Receipt className="h-4 w-4 text-[#6B8F71]" />
            Purchase &amp; Order History ({orders.length})
          </h3>
        </div>

        {orders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3">Order Number</th>
                  <th className="px-4 py-3">Courses</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3 text-right">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#F9FAF9]/75">
                    <td className="px-4 py-3 font-mono font-semibold text-[#1F2937]">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-[#374151]">
                      {ord.items.map((i) => i.courseTitle).join(", ")}
                    </td>
                    <td className="px-4 py-3 text-[#6B7280]">
                      {formatShortDate(ord.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#1F2937]">
                      {formatPrice(ord.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Badge variant="outline" className="capitalize">
                        <ShieldCheck className="mr-1 h-3 w-3 text-[#16A34A]" />
                        {ord.paymentStatus}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[#6B7280]">No orders found for this student.</p>
        )}
      </div>
    </div>
  );
}
