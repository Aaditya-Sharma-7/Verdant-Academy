"use client";

import React, { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  BookOpen,
  Globe,
  HelpCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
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
import { EmptyState } from "@/components/common/EmptyState";
import {
  supportService,
  type SupportTicketItem,
} from "@/lib/services/dashboard.service";

interface UserSupportViewProps {
  roleLabel: "Student" | "Instructor";
}

export function UserSupportView({ roleLabel }: UserSupportViewProps) {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [activeTicket, setActiveTicket] = useState<SupportTicketItem | null>(null);
  const [replyText, setReplyText] = useState("");

  // Create form state
  const [formIssueType, setFormIssueType] = useState<"general" | "course">("general");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [availableCourses, setAvailableCourses] = useState<{ id: string; title: string }[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(false);
  const [formSubject, setFormSubject] = useState("");
  const [formCategory, setFormCategory] = useState("General");
  const [formPriority, setFormPriority] = useState("Medium");
  const [formMessage, setFormMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch only published courses uploaded on the website
  useEffect(() => {
    let isMounted = true;
    async function loadUploadedCourses() {
      setIsLoadingCourses(true);
      try {
        // 1. Fetch published courses uploaded to the website
        const res = await fetch("/api/v1/courses?limit=100", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          const items = json?.data?.items || json?.data || [];
          if (Array.isArray(items) && items.length > 0) {
            const mapped = items
              .map((c: { _id?: string; id?: string; title?: string }) => ({
                id: String(c._id || c.id || ""),
                title: String(c.title || "").trim(),
              }))
              .filter((c) => c.id && c.title);

            if (mapped.length > 0 && isMounted) {
              setAvailableCourses(mapped);
              setSelectedCourseId((prev) => prev || mapped[0].id);
              return;
            }
          }
        }

        // 2. Fallback to student's enrolled courses if available
        const enrollRes = await fetch("/api/v1/enrollments/my-learning", { credentials: "include" });
        if (enrollRes.ok) {
          const enrollJson = await enrollRes.json();
          const enrollments = enrollJson?.data?.enrollments || [];
          if (Array.isArray(enrollments) && enrollments.length > 0) {
            const enrolledMapped = enrollments
              .map((e: { course?: { _id?: string; id?: string; title?: string } | string; courseTitle?: string }) => ({
                id: String(typeof e.course === "object" && e.course ? e.course._id || e.course.id || "" : e.course || ""),
                title: String((typeof e.course === "object" && e.course ? e.course.title : "") || e.courseTitle || "").trim(),
              }))
              .filter((c) => c.id && c.title);

            if (enrolledMapped.length > 0 && isMounted) {
              setAvailableCourses(enrolledMapped);
              setSelectedCourseId((prev) => prev || enrolledMapped[0].id);
              return;
            }
          }
        }
      } catch (err) {
        console.warn("[SUPPORT] Could not load uploaded courses:", err);
      } finally {
        if (isMounted) setIsLoadingCourses(false);
      }
    }

    loadUploadedCourses();
    return () => {
      isMounted = false;
    };
  }, []);

  const loadTickets = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await supportService.getMyTickets();
      setTickets(res || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load support tickets";
      console.warn("Could not fetch support tickets:", msg);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    supportService
      .getMyTickets()
      .then((res) => {
        if (!active) return;
        setTickets(res || []);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load support tickets";
        console.warn("Could not fetch support tickets:", msg);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSubject.trim() || !formMessage.trim()) return;
    if (formIssueType === "course" && !selectedCourseId) {
      toast.error("Please select the course with which you are experiencing an issue.");
      return;
    }

    try {
      setIsSubmitting(true);
      const chosenCourse = availableCourses.find((c) => c.id === selectedCourseId);
      const newTicket = await supportService.createTicket({
        subject: formSubject.trim(),
        message: formMessage.trim(),
        category: formCategory,
        priority: formPriority,
        issueType: formIssueType,
        courseId: formIssueType === "course" ? selectedCourseId : undefined,
        courseTitle: formIssueType === "course" && chosenCourse ? chosenCourse.title : undefined,
      });
      setTickets((prev) => [newTicket, ...prev]);
      setCreateModalOpen(false);
      setFormSubject("");
      setFormMessage("");
      setFormCategory("General");
      setFormPriority("Medium");
      setFormIssueType("general");
      setSelectedCourseId("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create support ticket");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;

    const msg = replyText.trim();
    setReplyText("");

    try {
      const updated = await supportService.addReply(activeTicket._id || activeTicket.id || "", msg);
      setActiveTicket(updated);
      setTickets((prev) =>
        prev.map((t) =>
          (t._id === updated._id || t.id === updated.id ? updated : t)
        )
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send reply");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Support & Help Desk
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Need help with your {roleLabel.toLowerCase()} account, courses, or billing? Submit a ticket to our support team.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadTickets}
            disabled={isLoading}
            className="h-9 px-2 text-[#6B7280]"
            title="Refresh tickets"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          <Button onClick={() => setCreateModalOpen(true)} size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" />
            New Support Ticket
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-[8px] border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Could not load tickets: {error}</span>
          </div>
          <button
            type="button"
            onClick={loadTickets}
            className="font-semibold underline hover:text-[#991B1B]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Ticket List */}
      <div className="rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs overflow-hidden">
        {tickets.length === 0 ? (
          <EmptyState
            icon={<HelpCircle className="h-8 w-8 text-[#6B8F71]" />}
            title="No support tickets yet"
            description="Have a question or encounter an issue? Create a support ticket and our team will get back to you."
            actionLabel="Create Ticket"
            onAction={() => setCreateModalOpen(true)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="py-3.5 pl-6 pr-4">Ticket ID</th>
                  <th className="py-3.5 pr-4">Subject & Category</th>
                  <th className="py-3.5 pr-4">Priority</th>
                  <th className="py-3.5 pr-4">Status</th>
                  <th className="py-3.5 pr-4">Date</th>
                  <th className="py-3.5 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {tickets.map((t) => {
                  const tId = t._id || t.id || "";
                  const dateStr = t.createdAt
                    ? new Date(t.createdAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "";

                  return (
                    <tr key={tId} className="transition-colors hover:bg-[#F9FAF9]">
                      <td className="py-4 pl-6 pr-4 font-mono text-xs font-bold text-[#1F2937]">
                        {t.ticketNumber}
                      </td>
                      <td className="py-4 pr-4 max-w-xs">
                        <p className="font-semibold text-[#1F2937] truncate">{t.subject}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-[#6B7280]">{t.category}</span>
                          {t.courseTitle && (
                            <span className="inline-flex items-center rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
                              Course: {t.courseTitle}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                            t.priority === "High" || t.priority === "Urgent"
                              ? "bg-[#FEF2F2] text-[#DC2626]"
                              : t.priority === "Medium"
                              ? "bg-[#FEFCE8] text-[#CA8A04]"
                              : "bg-[#F3F4F6] text-[#374151]"
                          }`}
                        >
                          {t.priority}
                        </span>
                      </td>
                      <td className="py-4 pr-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            t.status === "Open"
                              ? "bg-[#EEF3EE] text-[#16A34A]"
                              : t.status === "In Progress"
                              ? "bg-[#FEFCE8] text-[#CA8A04]"
                              : "bg-[#F3F4F6] text-[#6B7280]"
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="py-4 pr-4 text-xs text-[#6B7280]">{dateStr}</td>
                      <td className="py-4 pr-6 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setActiveTicket(t)}
                          className="h-8 gap-1.5 text-xs"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          View Thread
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Ticket Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Support Ticket</DialogTitle>
            <DialogDescription>
              Submit an issue or inquiry to the Verdant Academy support team.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTicket} className="space-y-4">
            {/* Issue Scope Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#374151]">Issue Scope</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormIssueType("general");
                    setSelectedCourseId("");
                    if (formCategory === "Course Content") setFormCategory("General");
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border p-2.5 text-xs font-medium transition-colors ${
                    formIssueType === "general"
                      ? "border-[#6B8F71] bg-[#EEF3EE] text-[#3B5941] shadow-2xs font-semibold"
                      : "border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-[#F9FAF9]"
                  }`}
                >
                  <Globe className="h-3.5 w-3.5 text-[#6B8F71]" />
                  <span>General Issue</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormIssueType("course");
                    setFormCategory("Course Content");
                    if (availableCourses.length > 0 && !selectedCourseId) {
                      setSelectedCourseId(availableCourses[0].id);
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border p-2.5 text-xs font-medium transition-colors ${
                    formIssueType === "course"
                      ? "border-[#6B8F71] bg-[#EEF3EE] text-[#3B5941] shadow-2xs font-semibold"
                      : "border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-[#F9FAF9]"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#6B8F71]" />
                  <span>Specific Course</span>
                </button>
              </div>
            </div>

            {/* Course Selector (Only when Course Problem is chosen) */}
            {formIssueType === "course" && (
              <div className="space-y-1.5 rounded-lg border border-[#D5E1D7] bg-[#F9FAF9] p-3">
                <label className="text-xs font-semibold text-[#1F2937]">
                  Select Affected Course <span className="text-[#DC2626]">*</span>
                </label>
                {isLoadingCourses ? (
                  <div className="flex items-center gap-2 py-2 text-xs text-[#6B7280]">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#6B8F71]" />
                    <span>Loading uploaded courses...</span>
                  </div>
                ) : availableCourses.length > 0 ? (
                  <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                    <SelectTrigger className="mt-1 bg-white text-xs">
                      <SelectValue placeholder="Choose uploaded course..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-56">
                      {availableCourses.map((c) => (
                        <SelectItem key={c.id} value={c.id} className="text-xs">
                          {c.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="rounded border border-[#E5E7EB] bg-white p-2.5 text-xs text-[#6B7280]">
                    No published courses are currently uploaded on the website.
                  </div>
                )}
                <p className="text-[11px] text-[#6B7280]">
                  This issue will be routed directly to the course instructor and the Verdant Academy admin team.
                </p>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-[#374151]">Subject</label>
              <Input
                value={formSubject}
                onChange={(e) => setFormSubject(e.target.value)}
                placeholder={formIssueType === "course" ? "e.g. Lesson 4 video player error" : "e.g. Billing inquiry"}
                required
                className="mt-1 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151]">Category</label>
                <Select value={formCategory} onValueChange={setFormCategory}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="General">General Inquiry</SelectItem>
                    <SelectItem value="Technical">Technical Issue</SelectItem>
                    <SelectItem value="Billing">Billing & Orders</SelectItem>
                    <SelectItem value="Course Content">Course Content</SelectItem>
                    <SelectItem value="Account">Account Settings</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#374151]">Priority</label>
                <Select value={formPriority} onValueChange={setFormPriority}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Message Details</label>
              <textarea
                value={formMessage}
                onChange={(e) => setFormMessage(e.target.value)}
                placeholder="Describe your issue with as much detail as possible..."
                rows={4}
                required
                className="mt-1 w-full rounded-md border border-[#D1D5DB] p-2.5 text-xs focus:outline-hidden focus:ring-1 focus:ring-[#6B8F71]"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Ticket"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Ticket Details & Conversation Modal */}
      <Dialog open={Boolean(activeTicket)} onOpenChange={(open) => !open && setActiveTicket(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <div className="flex items-center justify-between pr-6">
              <span className="font-mono text-xs font-bold text-[#6B8F71]">
                {activeTicket?.ticketNumber}
              </span>
              <Badge
                className={
                  activeTicket?.status === "Open"
                    ? "bg-[#EEF3EE] text-[#16A34A]"
                    : "bg-[#F3F4F6] text-[#6B7280]"
                }
              >
                {activeTicket?.status}
              </Badge>
            </div>
            <DialogTitle className="text-base font-bold text-[#1F2937]">
              {activeTicket?.subject}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#6B7280]">
              Category: <strong className="text-[#1F2937]">{activeTicket?.category}</strong> ·
              Priority: <strong className="text-[#1F2937]">{activeTicket?.priority}</strong>
            </DialogDescription>
            {activeTicket?.courseTitle && (
              <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1.5 text-xs text-[#1D4ED8]">
                <span>
                  <strong>Related Course:</strong> {activeTicket.courseTitle}
                </span>
                {activeTicket.instructorName && (
                  <span className="text-[#3B82F6]">
                    • <strong>Instructor:</strong> {activeTicket.instructorName}
                  </span>
                )}
              </div>
            )}
          </DialogHeader>

          {/* Conversation Thread */}
          <div className="max-h-72 space-y-3 overflow-y-auto rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-4 text-xs">
            {activeTicket?.messages?.map((msg, idx) => {
              const isAdmin = msg.senderName === "Admin" || msg.sender === "admin";
              return (
                <div
                  key={msg._id || `msg-${idx}`}
                  className={`flex flex-col gap-1 rounded-[8px] p-3 ${
                    isAdmin
                      ? "border border-[#D5E1D7] bg-[#EEF3EE]/80"
                      : "border border-[#E5E7EB] bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1F2937]">
                      {msg.senderName || (isAdmin ? "Support Agent" : "You")}
                      {isAdmin && (
                        <span className="ml-1 text-[10px] font-normal text-[#6B8F71]">
                          (Support Agent)
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-[#9CA3AF]">
                      {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed text-[#374151]">{msg.text}</p>
                </div>
              );
            })}
          </div>

          {/* Reply Form */}
          {activeTicket?.status !== "Closed" ? (
            <form onSubmit={handleSendReply} className="space-y-3 pt-2">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type your response to support..."
                rows={3}
                required
                className="w-full rounded-[8px] border border-[#D1D5DB] p-2.5 text-xs focus:outline-hidden focus:ring-1 focus:ring-[#6B8F71]"
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setActiveTicket(null)}>
                  Close View
                </Button>
                <Button type="submit" size="sm" className="gap-1.5 text-xs">
                  <Send className="h-3.5 w-3.5" />
                  Send Reply
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <div className="rounded-[8px] bg-[#F3F4F6] p-3 text-center text-xs text-[#6B7280]">
              This ticket is closed. If you require further assistance, please submit a new support ticket.
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

