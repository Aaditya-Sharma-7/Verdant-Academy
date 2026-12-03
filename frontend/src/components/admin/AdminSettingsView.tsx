"use client";

import React, { useState } from "react";
import {
  Bell,
  Building,
  Check,
  Mail,
  Palette,
  RefreshCw,
  Save,
  Sliders,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { useAdmin } from "@/providers/AdminProvider";

export function AdminSettingsView() {
  const { settings, updateSettings, resetDemoData } = useAdmin();

  const [activeTab, setActiveTab] = useState<
    "platform" | "general" | "branding" | "contact" | "notifications" | "demo"
  >("platform");

  // Form states initialized from settings
  const [platformName, setPlatformName] = useState(settings.platformName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [contactPhone, setContactPhone] = useState(settings.contactPhone);
  const [address, setAddress] = useState(settings.address);
  const [currency, setCurrency] = useState(settings.currency);
  const [timezone, setTimezone] = useState(settings.defaultTimezone);

  // Toggles
  const [courseApprovalRequired, setCourseApprovalRequired] = useState(
    settings.courseApprovalRequired
  );
  const [allowInstructorReg, setAllowInstructorReg] = useState(
    settings.allowInstructorRegistration
  );
  const [allowReviews, setAllowReviews] = useState(settings.allowCourseReviews);
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);

  // Notifications
  const [notifOrders, setNotifOrders] = useState(
    settings.emailNotifications.newOrders
  );
  const [notifApps, setNotifApps] = useState(
    settings.emailNotifications.newApplications
  );
  const [notifSubmissions, setNotifSubmissions] = useState(
    settings.emailNotifications.newSubmissions
  );
  const [notifAlerts, setNotifAlerts] = useState(
    settings.emailNotifications.systemAlerts
  );

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      platformName,
      tagline,
      supportEmail,
      contactPhone,
      address,
      currency,
      defaultTimezone: timezone,
      courseApprovalRequired,
      allowInstructorRegistration: allowInstructorReg,
      allowCourseReviews: allowReviews,
      maintenanceMode,
      emailNotifications: {
        newOrders: notifOrders,
        newApplications: notifApps,
        newSubmissions: notifSubmissions,
        systemAlerts: notifAlerts,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Platform Configurations</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Customize system branding, business metadata, automated review gates, and demo datasets.
          </p>
        </div>
        <Button onClick={handleSaveAll} size="sm" className="gap-1.5">
          <Save className="h-4 w-4" />
          Save Configurations
        </Button>
      </div>

      {/* Tabs and Form Layout (SRS 16.19) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Navigation Sidebar for Settings */}
        <div className="space-y-1 rounded-[12px] border border-[#E5E7EB] bg-white p-3 shadow-xs lg:col-span-1">
          <button
            type="button"
            onClick={() => setActiveTab("platform")}
            className={`flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-xs font-semibold transition-colors ${
              activeTab === "platform"
                ? "bg-[#EEF3EE] text-[#3B5941]"
                : "text-[#6B7280] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
            }`}
          >
            <Building className="h-4 w-4" />
            Platform Information
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("general")}
            className={`flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-xs font-semibold transition-colors ${
              activeTab === "general"
                ? "bg-[#EEF3EE] text-[#3B5941]"
                : "text-[#6B7280] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
            }`}
          >
            <Sliders className="h-4 w-4" />
            General Settings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("branding")}
            className={`flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-xs font-semibold transition-colors ${
              activeTab === "branding"
                ? "bg-[#EEF3EE] text-[#3B5941]"
                : "text-[#6B7280] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
            }`}
          >
            <Palette className="h-4 w-4" />
            Branding & Themes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("contact")}
            className={`flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-xs font-semibold transition-colors ${
              activeTab === "contact"
                ? "bg-[#EEF3EE] text-[#3B5941]"
                : "text-[#6B7280] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
            }`}
          >
            <Mail className="h-4 w-4" />
            Contact Information
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("notifications")}
            className={`flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-xs font-semibold transition-colors ${
              activeTab === "notifications"
                ? "bg-[#EEF3EE] text-[#3B5941]"
                : "text-[#6B7280] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
            }`}
          >
            <Bell className="h-4 w-4" />
            Notification Settings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("demo")}
            className={`flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-xs font-semibold transition-colors ${
              activeTab === "demo"
                ? "bg-[#FEF2F2] text-[#DC2626]"
                : "text-[#6B7280] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
            }`}
          >
            <RefreshCw className="h-4 w-4" />
            Demo Configuration
          </button>
        </div>

        {/* Settings Body Form */}
        <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-xs lg:col-span-3">
          <form onSubmit={handleSaveAll} className="space-y-6">
            {/* Section 1: Platform Information */}
            {activeTab === "platform" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#1F2937]">Platform Information</h2>
                  <p className="text-xs text-[#6B7280]">
                    Core naming conventions, header metadata, and platform identity.
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="font-semibold text-[#374151]">Platform Name</label>
                    <Input
                      value={platformName}
                      onChange={(e) => setPlatformName(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#374151]">Platform Tagline</label>
                    <Input
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="font-semibold text-[#374151]">Default Currency</label>
                      <Input
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-[#374151]">Default Timezone</label>
                      <Input
                        value={timezone}
                        onChange={(e) => setTimezone(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Section 2: General Settings */}
            {activeTab === "general" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#1F2937]">General Automation & Policies</h2>
                  <p className="text-xs text-[#6B7280]">
                    Toggle automated review gates and platform behavioral workflows.
                  </p>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] p-3.5">
                    <div>
                      <p className="font-semibold text-[#1F2937]">Course Approval Requirement</p>
                      <p className="text-[#6B7280]">Require administrative sign-off before instructor courses appear in the public catalog.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={courseApprovalRequired}
                      onChange={(e) => setCourseApprovalRequired(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#6B8F71]"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] p-3.5">
                    <div>
                      <p className="font-semibold text-[#1F2937]">Open Instructor Onboarding</p>
                      <p className="text-[#6B7280]">Allow external domain experts to submit teaching applications via /become-instructor.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowInstructorReg}
                      onChange={(e) => setAllowInstructorReg(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#6B8F71]"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] p-3.5">
                    <div>
                      <p className="font-semibold text-[#1F2937]">Student Course Reviews</p>
                      <p className="text-[#6B7280]">Permit enrolled students to submit star ratings and text testimonials.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowReviews}
                      onChange={(e) => setAllowReviews(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#6B8F71]"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] p-3.5">
                    <div>
                      <p className="font-semibold text-[#1F2937]">Maintenance Mode</p>
                      <p className="text-[#6B7280]">Place public catalog into read-only scheduled downtime window.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={maintenanceMode}
                      onChange={(e) => setMaintenanceMode(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#DC2626]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Section 3: Branding */}
            {activeTab === "branding" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#1F2937]">Design System & Branding Tokens</h2>
                  <p className="text-xs text-[#6B7280]">
                    Strict compliance with the Natural Neutral + Sage Green palette.
                  </p>
                </div>

                <div className="space-y-3 rounded-[8px] border border-[#E5E7EB] p-4 text-xs">
                  <p className="font-semibold text-[#1F2937]">Active Platform Color Palette</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-[6px] border border-[#E5E7EB] p-2.5">
                      <div className="h-6 w-full rounded bg-[#374151]" />
                      <p className="mt-1 font-semibold text-[#1F2937]">Primary #374151</p>
                      <span className="text-[10px] text-[#6B7280]">Slate Charcoal</span>
                    </div>
                    <div className="rounded-[6px] border border-[#E5E7EB] p-2.5">
                      <div className="h-6 w-full rounded bg-[#6B8F71]" />
                      <p className="mt-1 font-semibold text-[#1F2937]">Accent #6B8F71</p>
                      <span className="text-[10px] text-[#6B7280]">Sage Green</span>
                    </div>
                    <div className="rounded-[6px] border border-[#E5E7EB] p-2.5">
                      <div className="h-6 w-full rounded bg-[#F9FAF9] border border-[#E5E7EB]" />
                      <p className="mt-1 font-semibold text-[#1F2937]">Surface #F9FAF9</p>
                      <span className="text-[10px] text-[#6B7280]">Neutral Off-White</span>
                    </div>
                    <div className="rounded-[6px] border border-[#E5E7EB] p-2.5">
                      <div className="h-6 w-full rounded bg-[#6B7280]" />
                      <p className="mt-1 font-semibold text-[#1F2937]">Secondary #6B7280</p>
                      <span className="text-[10px] text-[#6B7280]">Muted Slate</span>
                    </div>
                  </div>
                  <div className="mt-3 rounded-[8px] bg-[#EEF3EE] p-3 text-[11px] text-[#3B5941]">
                    Theme locked to Natural Neutral + Sage Green. Prohibited colors (blue, navy, teal, orange, etc.) are strictly disabled system-wide.
                  </div>
                </div>
              </div>
            )}

            {/* Section 4: Contact Information */}
            {activeTab === "contact" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#1F2937]">Corporate Contact Coordinates</h2>
                  <p className="text-xs text-[#6B7280]">
                    Official support addresses published in footers, invoices, and legal disclosures.
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="font-semibold text-[#374151]">Customer Support Email</label>
                    <Input
                      type="email"
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#374151]">Toll-Free Helpdesk Phone</label>
                    <Input
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#374151]">Corporate Headquarters Address</label>
                    <textarea
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      rows={3}
                      className="mt-1 w-full rounded-[8px] border border-[#E5E7EB] p-2.5 text-xs text-[#1F2937] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Section 5: Notification Settings */}
            {activeTab === "notifications" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#1F2937]">Administrative Email Notifications</h2>
                  <p className="text-xs text-[#6B7280]">
                    Configure administrative email digest alerts for critical events.
                  </p>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] p-3.5">
                    <div>
                      <p className="font-semibold text-[#1F2937]">New Student Purchases</p>
                      <p className="text-[#6B7280]">Send real-time confirmation digests for incoming course enrollments.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifOrders}
                      onChange={(e) => setNotifOrders(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#6B8F71]"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] p-3.5">
                    <div>
                      <p className="font-semibold text-[#1F2937]">New Instructor Submissions</p>
                      <p className="text-[#6B7280]">Notify when an applicant submits teaching credentials.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifApps}
                      onChange={(e) => setNotifApps(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#6B8F71]"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] p-3.5">
                    <div>
                      <p className="font-semibold text-[#1F2937]">Course Review Queues</p>
                      <p className="text-[#6B7280]">Alert moderators when a new syllabus is ready for editorial approval.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifSubmissions}
                      onChange={(e) => setNotifSubmissions(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#6B8F71]"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] p-3.5">
                    <div>
                      <p className="font-semibold text-[#1F2937]">System Health & Security Alerts</p>
                      <p className="text-[#6B7280]">Immediate warnings on failed webhook retries or high-frequency refunds.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifAlerts}
                      onChange={(e) => setNotifAlerts(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#6B8F71]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Section 6: Demo Configuration */}
            {activeTab === "demo" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#1F2937]">Demo Environment State</h2>
                  <p className="text-xs text-[#6B7280]">
                    Manage the client-side state storage powering this prototype environment.
                  </p>
                </div>

                <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-4 text-xs leading-relaxed text-[#4B5563]">
                  This platform runs strictly frontend mock data without server-side databases or third-party gateways. Changes you make to orders, courses, tickets, and user accounts are persisted in your browser&apos;s local storage.
                </div>

                <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-4">
                  <h3 className="text-xs font-bold text-[#DC2626]">Reset Demo State</h3>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Revert all users, courses, categories, approvals, orders, and support tickets back to pristine default factory mock data.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmResetOpen(true)}
                    className="mt-3 text-xs text-[#DC2626] hover:bg-[#FEE2E2]"
                  >
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    Reset Admin Demo Data
                  </Button>
                </div>
              </div>
            )}

            <div className="flex justify-end border-t border-[#E5E7EB] pt-4">
              <Button type="submit" className="gap-1.5">
                <Check className="h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Confirmation Dialog: Reset Demo Data */}
      <ConfirmationDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Reset Entire Admin Demo State?"
        description="This will clear your local storage modifications for users, courses, categories, and orders, resetting all data to the initial factory seeds."
        confirmLabel="Reset All Data"
        variant="destructive"
        onConfirm={() => {
          resetDemoData();
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
}

