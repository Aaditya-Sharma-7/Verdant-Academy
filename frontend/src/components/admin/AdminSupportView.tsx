"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AdminImage } from "@/components/admin/AdminImage";
import {
  AlertCircle,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  X,
  XCircle,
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
import { Pagination } from "@/components/common/Pagination";
import { useAdmin } from "@/providers/AdminProvider";
import {
  supportService,
  type SupportTicketItem,
} from "@/lib/services/dashboard.service";
import type { AdminSupportTicket, TicketPriority, TicketStatus } from "@/types";

const ITEMS_PER_PAGE = 7;

export function AdminSupportView() {
  const {
    tickets: fallbackTickets,
    replyTicket: fallbackReply,
    closeTicket: fallbackClose,
    reopenTicket: fallbackReopen,
  } = useAdmin();

  const [liveTickets, setLiveTickets] = useState<SupportTicketItem[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [activeTicket, setActiveTicket] = useState<AdminSupportTicket | null>(null);
  const [replyText, setReplyText] = useState("");

  const loadTickets = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await supportService.getAdminTickets({
        status: statusFilter !== "all" ? statusFilter : undefined,
        priority: priorityFilter !== "all" ? priorityFilter : undefined,
      });
      setLiveTickets(res.tickets || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reach support tickets API";
      console.warn("Falling back to local support tickets:", msg);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    let active = true;
    supportService
      .getAdminTickets({
        status: statusFilter !== "all" ? statusFilter : undefined,
        priority: priorityFilter !== "all" ? priorityFilter : undefined,
      })
      .then((res) => {
        if (!active) return;
        setLiveTickets(res.tickets || []);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to reach support tickets API";
        console.warn("Falling back to local support tickets:", msg);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, priorityFilter]);

  // Combined tickets prioritized by live database
  const ticketsList = useMemo<AdminSupportTicket[]>(() => {
    if (liveTickets !== null) {
      return liveTickets.map((t) => {
        const userObj = typeof t.user === "object" && t.user !== null ? t.user : null;
        const courseObj = typeof t.course === "object" && t.course !== null ? t.course : null;
        const instructorObj = typeof t.instructor === "object" && t.instructor !== null ? t.instructor : null;
        return {
          id: t._id || t.id || "",
          ticketNumber: t.ticketNumber,
          userName: t.userName || userObj?.name || "Learner",
          userEmail: t.userEmail || userObj?.email || "",
          userRole: ((t.userRole || userObj?.role || "student") as "student" | "instructor" | "admin") || "student",
          subject: t.subject,
          date: t.createdAt ? t.createdAt.split("T")[0] : "",
          priority: ((t.priority.charAt(0).toUpperCase() + t.priority.slice(1).toLowerCase()) as TicketPriority) || "Medium",
          status: (t.status as TicketStatus) || "Open",
          issueType: (t.issueType as "general" | "course") || "general",
          courseTitle: t.courseTitle || courseObj?.title || "",
          instructorName: t.instructorName || instructorObj?.name || "",
          messages: (t.messages || []).map((m, idx) => ({
            id: m._id || `msg-${idx}`,
            sender: (m.senderName === "Admin" ? "admin" : "user") as "user" | "admin",
            senderName: m.senderName || "User",
            senderAvatar: "/students/student-1.svg",
            text: m.text,
            timestamp: m.timestamp
              ? new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "",
          })),
        };
      });
    }
    return fallbackTickets;
  }, [liveTickets, fallbackTickets]);

  const filtered = useMemo(() => {
    return ticketsList.filter((t) => {
      const matchSearch =
        t.ticketNumber.toLowerCase().includes(search.toLowerCase()) ||
        t.userName.toLowerCase().includes(search.toLowerCase()) ||
        t.userEmail.toLowerCase().includes(search.toLowerCase()) ||
        t.subject.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || t.status.toLowerCase() === statusFilter.toLowerCase();
      const matchPriority = priorityFilter === "all" || t.priority.toLowerCase() === priorityFilter.toLowerCase();
      return matchSearch && matchStatus && matchPriority;
    });
  }, [ticketsList, search, statusFilter, priorityFilter]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1;
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    const msg = replyText.trim();
    setReplyText("");

    try {
      await supportService.addReply(activeTicket.id, msg);
      // Update active ticket view with new reply
      const newMsg = {
        id: `msg-${Date.now()}`,
        sender: "admin" as const,
        senderName: "Admin",
        senderAvatar: "/instructors/claire-dubois.svg",
        text: msg,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setActiveTicket((prev) =>
        prev
          ? {
              ...prev,
              messages: [...prev.messages, newMsg],
              status: prev.status === "Open" ? "In Progress" : prev.status,
            }
          : null
      );
      loadTickets();
    } catch {
      fallbackReply(activeTicket.id, msg);
      const updated = ticketsList.find((t) => t.id === activeTicket.id);
      if (updated) setActiveTicket(updated);
    }
  };

  const handleCloseTicket = async (ticketId: string) => {
    try {
      await supportService.updateStatus(ticketId, "Closed");
      setLiveTickets((prev) =>
        prev ? prev.map((t) => (t._id === ticketId || t.id === ticketId ? { ...t, status: "Closed" } : t)) : null
      );
    } catch {
      fallbackClose(ticketId);
    }
  };

  const handleReopenTicket = async (ticketId: string) => {
    try {
      await supportService.updateStatus(ticketId, "Open");
      setLiveTickets((prev) =>
        prev ? prev.map((t) => (t._id === ticketId || t.id === ticketId ? { ...t, status: "Open" } : t)) : null
      );
    } catch {
      fallbackReopen(ticketId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Helpdesk & Support Tickets</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Resolve student and instructor inquiries, dispatch administrative replies, and maintain resolution SLAs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-[#EEF3EE] text-[#3B5941] text-xs">
            {ticketsList.filter((t) => t.status !== "Closed").length} Open Tickets
          </Badge>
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
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-[8px] border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Connected using local storage mode ({error}).</span>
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
            placeholder="Search ticket number, user, subject..."
            className="h-9 pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280]">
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
                <SelectItem value="Open">Open</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#6B7280]">
            <span className="font-medium">Priority:</span>
            <Select
              value={priorityFilter}
              onValueChange={(val) => {
                setPriorityFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 min-w-[130px] text-xs">
                <SelectValue placeholder="All Priorities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(search || statusFilter !== "all" || priorityFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPriorityFilter("all");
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

      {/* Tickets Table */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">Ticket ID</th>
                  <th className="px-4 py-3.5">User</th>
                  <th className="px-4 py-3.5">Subject</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((tkt) => (
                  <tr key={tkt.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#1F2937]">
                      {tkt.ticketNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#1F2937]">{tkt.userName}</p>
                      <p className="text-xs text-[#6B7280]">{tkt.userEmail}</p>
                    </td>
                    <td className="max-w-[260px] px-4 py-3.5">
                      <p className="truncate font-medium text-[#1F2937]">{tkt.subject}</p>
                      {tkt.courseTitle && (
                        <span className="mt-1 inline-flex items-center rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
                          Course: {tkt.courseTitle}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">{tkt.date}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                          tkt.priority === "High"
                            ? "bg-[#FEF2F2] text-[#DC2626]"
                            : tkt.priority === "Medium"
                            ? "bg-[#FEFCE8] text-[#CA8A04]"
                            : "bg-[#F3F4F6] text-[#374151]"
                        }`}
                      >
                        {tkt.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          tkt.status === "Open"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : tkt.status === "In Progress"
                            ? "bg-[#FEFCE8] text-[#CA8A04]"
                            : "bg-[#F3F4F6] text-[#6B7280]"
                        }`}
                      >
                        {tkt.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveTicket(tkt)}
                          className="h-8 gap-1 px-2.5 text-xs text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                        {tkt.status !== "Closed" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCloseTicket(tkt.id)}
                            className="h-8 gap-1 px-2.5 text-xs text-[#DC2626] hover:bg-[#FEF2F2]"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Close
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleReopenTicket(tkt.id)}
                            className="h-8 gap-1 px-2.5 text-xs text-[#6B8F71] hover:bg-[#EEF3EE]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reopen
                          </Button>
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
            title="No support tickets found"
            description="All student and instructor tickets have been cleared or match no filters."
          />
        )}
      </div>

      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Ticket Details & Thread Dialog */}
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
              Submitted by <strong className="text-[#1F2937]">{activeTicket?.userName}</strong> (
              {activeTicket?.userEmail}) on {activeTicket?.date}
            </DialogDescription>
            {activeTicket?.courseTitle && (
              <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1.5 text-xs text-[#1D4ED8]">
                <span>
                  <strong>Course:</strong> {activeTicket.courseTitle}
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
            {activeTicket?.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 rounded-[8px] p-3 ${
                  msg.sender === "admin"
                    ? "border border-[#D5E1D7] bg-[#EEF3EE]/80"
                    : "border border-[#E5E7EB] bg-white"
                }`}
              >
                <div className="shrink-0">
                  <AdminImage
                    src={msg.senderAvatar}
                    alt={msg.senderName}
                    width={28}
                    height={28}
                    fallbackType="avatar"
                    className="h-7 w-7 rounded-full border border-[#E5E7EB] object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1F2937]">
                      {msg.senderName}
                      {msg.sender === "admin" && (
                        <span className="ml-1 text-[10px] font-normal text-[#6B8F71]">
                          (Support Agent)
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-[#9CA3AF]">{msg.timestamp}</span>
                  </div>
                  <p className="mt-1 leading-relaxed text-[#374151]">{msg.text}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Reply Form */}
          {activeTicket?.status !== "Closed" ? (
            <form onSubmit={handleSendReply} className="space-y-3 pt-2">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type your official administrative reply..."
                rows={3}
                required
                className="w-full rounded-[8px] border border-[#D1D5DB] p-2.5 text-xs focus:outline-hidden focus:ring-1 focus:ring-[#6B8F71]"
              />
              <DialogFooter className="flex items-center justify-between sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (activeTicket) handleCloseTicket(activeTicket.id);
                    setActiveTicket(null);
                  }}
                  className="text-xs text-[#DC2626]"
                >
                  Close Ticket
                </Button>
                <Button type="submit" size="sm" className="gap-1.5 text-xs">
                  <Send className="h-3.5 w-3.5" />
                  Send Reply
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <div className="rounded-[8px] bg-[#F3F4F6] p-3 text-center text-xs text-[#6B7280]">
              This ticket is closed. Reopen it to resume correspondence.
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
