"use client";

import React, { useMemo, useState } from "react";
import { AdminImage } from "@/components/admin/AdminImage";
import {
  Edit2,
  Eye,
  KeyRound,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from "lucide-react";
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
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { useAdmin } from "@/providers/AdminProvider";
import { useAuth } from "@/providers/AuthProvider";
import type { AdminUser, AdminUserRole, AdminUserStatus } from "@/types";

const ITEMS_PER_PAGE = 7;

export function AdminUsersView() {
  const { users, addUser, suspendUser, activateUser, deleteUser, editUser } = useAdmin();
  const { provisionUserByAdmin } = useAuth();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  // Modals state
  const [viewingUser, setViewingUser] = useState<AdminUser | null>(null);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [userToToggleStatus, setUserToToggleStatus] = useState<AdminUser | null>(null);

  // Provisioning Modal state
  const [provisionOpen, setProvisionOpen] = useState(false);
  const [provName, setProvName] = useState("");
  const [provEmail, setProvEmail] = useState("");
  const [provRole, setProvRole] = useState<"instructor" | "admin">("instructor");
  const [provTempPassword, setProvTempPassword] = useState("Temp@12345");
  const [provError, setProvError] = useState<string | null>(null);

  const handleGeneratePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
    let pwd = "";
    for (let i = 0; i < 8; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setProvTempPassword(`Temp@${pwd}`);
  };

  const handleOpenProvision = () => {
    setProvName("");
    setProvEmail("");
    setProvRole("instructor");
    handleGeneratePassword();
    setProvError(null);
    setProvisionOpen(true);
  };

  const handleProvisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProvError(null);
    try {
      if (!provName.trim() || !provEmail.trim() || !provTempPassword.trim()) {
        setProvError("Please fill in all required fields.");
        return;
      }
      const created = await provisionUserByAdmin({
        fullName: provName,
        email: provEmail,
        tempPassword: provTempPassword,
        role: provRole,
      });

      addUser({
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
        status: "Active",
        joinedDate: "Today",
        avatar: created.avatar,
      });

      setProvisionOpen(false);
    } catch (err: unknown) {
      setProvError(
        err instanceof Error ? err.message : "Failed to provision account."
      );
    }
  };

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<AdminUserRole>("student");
  const [editStatus, setEditStatus] = useState<AdminUserStatus>("Active");

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase());
      const matchRole = roleFilter === "all" || u.role === roleFilter;
      const matchStatus = statusFilter === "all" || u.status === statusFilter;
      return matchSearch && matchRole && matchStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE) || 1;
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsers, currentPage]);

  const handleOpenEdit = (user: AdminUser) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditEmail(user.email);
    setEditRole(user.role);
    setEditStatus(user.status);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    editUser(editingUser.id, {
      name: editName,
      email: editEmail,
      role: editRole,
      status: editStatus,
    });
    setEditingUser(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">User Management</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Browse, inspect, filter, modify, and moderate all platform user accounts.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            onClick={handleOpenProvision}
            className="gap-1.5 bg-[#6B8F71] hover:bg-[#587A5E] text-white"
          >
            <UserPlus className="h-4 w-4" />
            Provision Account
          </Button>
          <Badge variant="outline" className="text-xs">
            {filteredUsers.length} Users Listed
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
            placeholder="Search by name or email..."
            className="h-9 pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Role Filter */}
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-medium">Role:</span>
            <Select
              value={roleFilter}
              onValueChange={(val) => {
                setRoleFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 min-w-[125px] text-xs">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="student">Student</SelectItem>
                <SelectItem value="instructor">Instructor</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-medium">Status:</span>
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 min-w-[130px] text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(search || roleFilter !== "all" || statusFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setRoleFilter("all");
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

      {/* Users Table */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginatedUsers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">User</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Registered</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginatedUsers.map((user) => (
                  <tr key={user.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* User Image + Name + Email */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <AdminImage
                          src={user.avatar}
                          alt={user.name}
                          width={36}
                          height={36}
                          fallbackType="avatar"
                          className="h-9 w-9 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] object-cover"
                        />
                        <div>
                          <p className="font-semibold text-[#1F2937]">{user.name}</p>
                          <p className="text-xs text-[#6B7280]">{user.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          user.role === "admin"
                            ? "bg-[#374151] text-white"
                            : user.role === "instructor"
                            ? "bg-[#EEF3EE] text-[#3B5941] font-semibold"
                            : "bg-[#F3F4F6] text-[#374151]"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>

                    {/* Registration Date */}
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {user.joinedDate}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          user.status === "Active"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : "bg-[#FEF2F2] text-[#DC2626]"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>

                    {/* Actions: View, Edit, Suspend/Activate, Delete */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingUser(user)}
                          aria-label={`View user ${user.name}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(user)}
                          aria-label={`Edit user ${user.name}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setUserToToggleStatus(user)}
                          aria-label={user.status === "Active" ? "Suspend user" : "Activate user"}
                          className={`h-8 w-8 p-0 ${
                            user.status === "Active"
                              ? "text-[#6B7280] hover:text-[#DC2626]"
                              : "text-[#16A34A] hover:text-[#16A34A]"
                          }`}
                        >
                          {user.status === "Active" ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setUserToDelete(user)}
                          aria-label={`Delete user ${user.name}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No Users Found"
            description="No users matched your current search criteria or role filters."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch("");
              setRoleFilter("all");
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

      {/* View User Modal */}
      <Dialog open={Boolean(viewingUser)} onOpenChange={() => setViewingUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>User Profile Details</DialogTitle>
            <DialogDescription>
              Comprehensive snapshot of the selected account record.
            </DialogDescription>
          </DialogHeader>
          {viewingUser && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-4 border-b border-[#E5E7EB] pb-4">
                <AdminImage
                  src={viewingUser.avatar}
                  alt={viewingUser.name}
                  width={56}
                  height={56}
                  fallbackType="avatar"
                  className="h-14 w-14 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] object-cover"
                />
                <div>
                  <h3 className="text-base font-bold text-[#1F2937]">{viewingUser.name}</h3>
                  <p className="text-xs text-[#6B7280]">{viewingUser.email}</p>
                  <div className="mt-1.5 flex gap-2">
                    <Badge variant="outline" className="capitalize text-[10px]">
                      {viewingUser.role}
                    </Badge>
                    <Badge
                      className={`text-[10px] ${
                        viewingUser.status === "Active"
                          ? "bg-[#EEF3EE] text-[#16A34A]"
                          : "bg-[#FEF2F2] text-[#DC2626]"
                      }`}
                    >
                      {viewingUser.status}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[8px] bg-[#F9FAF9] p-2.5">
                  <span className="text-[#6B7280]">Registered On</span>
                  <p className="font-semibold text-[#1F2937]">{viewingUser.joinedDate}</p>
                </div>
                <div className="rounded-[8px] bg-[#F9FAF9] p-2.5">
                  <span className="text-[#6B7280]">User ID</span>
                  <p className="font-mono font-semibold text-[#1F2937]">{viewingUser.id}</p>
                </div>
                {viewingUser.totalSpent !== undefined && (
                  <div className="rounded-[8px] bg-[#F9FAF9] p-2.5">
                    <span className="text-[#6B7280]">Total Spent</span>
                    <p className="font-semibold text-[#1F2937]">₹{viewingUser.totalSpent}</p>
                  </div>
                )}
                {viewingUser.earnings !== undefined && (
                  <div className="rounded-[8px] bg-[#F9FAF9] p-2.5">
                    <span className="text-[#6B7280]">Total Earnings</span>
                    <p className="font-semibold text-[#1F2937]">₹{viewingUser.earnings}</p>
                  </div>
                )}
                {viewingUser.coursesCount !== undefined && (
                  <div className="rounded-[8px] bg-[#F9FAF9] p-2.5">
                    <span className="text-[#6B7280]">Courses</span>
                    <p className="font-semibold text-[#1F2937]">{viewingUser.coursesCount}</p>
                  </div>
                )}
                {viewingUser.rating !== undefined && (
                  <div className="rounded-[8px] bg-[#F9FAF9] p-2.5">
                    <span className="text-[#6B7280]">Instructor Rating</span>
                    <p className="font-semibold text-[#1F2937]">★ {viewingUser.rating}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingUser(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={Boolean(editingUser)} onOpenChange={() => setEditingUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit User Profile</DialogTitle>
            <DialogDescription>
              Modify role assignments or user account status.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4 py-2">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Full Name</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Email Address</label>
              <Input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                required
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151] dark:text-[#E5E7EB]">Role</label>
                <div className="mt-1">
                  <Select
                    value={editRole}
                    onValueChange={(val) => setEditRole(val as AdminUserRole)}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student">Student</SelectItem>
                      <SelectItem value="instructor">Instructor</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#374151] dark:text-[#E5E7EB]">Account Status</label>
                <div className="mt-1">
                  <Select
                    value={editStatus}
                    onValueChange={(val) => setEditStatus(val as AdminUserStatus)}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setEditingUser(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Suspend / Activate Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(userToToggleStatus)}
        onOpenChange={(open) => !open && setUserToToggleStatus(null)}
        title={
          userToToggleStatus?.status === "Active"
            ? `Suspend ${userToToggleStatus.name}?`
            : `Activate ${userToToggleStatus?.name}?`
        }
        description={
          userToToggleStatus?.status === "Active"
            ? "Suspending this user will restrict dashboard access and disable new enrollments."
            : "Activating this user will restore full platform access and learning privileges."
        }
        confirmLabel={userToToggleStatus?.status === "Active" ? "Suspend Account" : "Activate Account"}
        variant={userToToggleStatus?.status === "Active" ? "destructive" : "default"}
        onConfirm={() => {
          if (!userToToggleStatus) return;
          if (userToToggleStatus.status === "Active") {
            suspendUser(userToToggleStatus.id);
          } else {
            activateUser(userToToggleStatus.id);
          }
          setUserToToggleStatus(null);
        }}
      />

      {/* Delete User Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(userToDelete)}
        onOpenChange={(open) => !open && setUserToDelete(null)}
        title={`Delete user ${userToDelete?.name}?`}
        description="Are you sure you want to delete this user record? This action cannot be undone."
        confirmLabel="Delete User"
        variant="destructive"
        onConfirm={() => {
          if (userToDelete) {
            deleteUser(userToDelete.id);
            setUserToDelete(null);
          }
        }}
      />

      {/* Provision Account Modal */}
      <Dialog open={provisionOpen} onOpenChange={setProvisionOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Provision Account</DialogTitle>
            <DialogDescription>
              Create a verified Instructor or Administrator account with a temporary password.
            </DialogDescription>
          </DialogHeader>

          {provError && (
            <div
              role="alert"
              className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-xs text-[#DC2626]"
            >
              {provError}
            </div>
          )}

          <form onSubmit={handleProvisionSubmit} className="space-y-4 py-2">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Full Name</label>
              <Input
                value={provName}
                onChange={(e) => setProvName(e.target.value)}
                placeholder="Dr. Jordan Hayes"
                required
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#374151]">Email Address</label>
              <Input
                type="email"
                value={provEmail}
                onChange={(e) => setProvEmail(e.target.value)}
                placeholder="instructor@example.com"
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151]">Account Role</label>
                <div className="mt-1">
                  <Select
                    value={provRole}
                    onValueChange={(val) => setProvRole(val as "instructor" | "admin")}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instructor">Instructor</SelectItem>
                      <SelectItem value="admin">Administrator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#374151]">Security Policy</label>
                <p className="mt-2 text-[11px] text-[#6B7280]">
                  {provRole === "instructor"
                    ? "Requires password change on first login"
                    : "Full platform admin rights"}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#374151]">Temporary Password</label>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="flex items-center gap-1 text-[11px] font-semibold text-[#6B8F71] hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  Regenerate
                </button>
              </div>
              <div className="relative mt-1">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                <Input
                  value={provTempPassword}
                  onChange={(e) => setProvTempPassword(e.target.value)}
                  required
                  className="pl-8 font-mono text-xs"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#6B7280]">
                Share this temporary password with the user. They will be required to change it upon initial sign-in.
              </p>
            </div>

            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setProvisionOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6B8F71] hover:bg-[#587A5E] text-white">
                Create &amp; Provision Account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

