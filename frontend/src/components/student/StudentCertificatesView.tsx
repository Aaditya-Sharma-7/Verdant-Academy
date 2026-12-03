"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Award, Download, Eye, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BrandLogo } from "@/components/common/BrandLogo";
import { useStudent } from "@/providers/StudentProvider";
import { getEnrolledCourseObjects } from "@/lib/services/student.service";

interface CertificateRecord {
  id: string;
  courseId: string;
  courseName: string;
  studentName: string;
  instructor: string;
  completionDate: string;
}

export function StudentCertificatesView() {
  const { enrollments, profile } = useStudent();
  const [activeCert, setActiveCert] = useState<CertificateRecord | null>(null);

  const completedCourses = getEnrolledCourseObjects(enrollments).filter(
    (item) => item.percent === 100
  );

  const certificates: CertificateRecord[] = completedCourses.map(
    ({ course, progress }, index) => ({
      id: `CERT-2026-${8841 + index}`,
      courseId: course.id,
      courseName: course.title,
      studentName: profile.fullName,
      instructor: course.instructorName,
      completionDate: progress.lastAccessed === "Just now"
        ? "November 12, 2026"
        : "October 29, 2026",
    })
  );

  const handlePrint = (cert: CertificateRecord) => {
    setActiveCert(cert);
    toast.success(`Preparing printable certificate ${cert.id}`);
    setTimeout(() => {
      if (typeof window !== "undefined") {
        window.print();
      }
    }, 250);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
          Certificates ({certificates.length})
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Verified completion certificates unlocked when 100% of a course&apos;s lessons are marked complete.
        </p>
      </div>

      {certificates.length === 0 ? (
        <EmptyState
          icon={<Award className="h-6 w-6" />}
          title="No certificates earned yet"
          description="Complete all lessons in any enrolled course to unlock your printable Certificate of Completion."
          actionLabel="Go to My Learning"
          actionHref="/student/my-learning"
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {certificates.map((cert) => (
            <article
              key={cert.id}
              className="flex flex-col justify-between rounded-[12px] border border-[#D5E1D7] bg-white p-6 shadow-[0_1px_3px_rgba(31,41,55,0.04)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="success">Verified Completion</Badge>
                  <span className="font-mono text-xs text-[#6B7280]">
                    {cert.id}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-[#1F2937]">
                  {cert.courseName}
                </h2>
                <div className="space-y-1 text-sm text-[#6B7280]">
                  <p>
                    Recipient:{" "}
                    <strong className="text-[#1F2937]">{cert.studentName}</strong>
                  </p>
                  <p>Instructor: {cert.instructor}</p>
                  <p>Completed: {cert.completionDate}</p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5 border-t border-[#E5E7EB] pt-4">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setActiveCert(cert)}
                >
                  <Eye className="h-4 w-4" />
                  View Certificate
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handlePrint(cert)}
                >
                  <Download className="h-4 w-4" />
                  Download / Print
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Printable Certificate Template Modal */}
      <Dialog
        open={Boolean(activeCert)}
        onOpenChange={(open) => !open && setActiveCert(null)}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Certificate of Completion</DialogTitle>
          </DialogHeader>

          {activeCert && (
            <div className="space-y-5">
              <div className="rounded-[12px] border-2 border-[#6B8F71] bg-[#F9FAF9] p-8 text-center">
                <div className="mx-auto flex justify-center">
                  <BrandLogo />
                </div>
                <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#6B8F71]">
                  Certificate of Completion
                </p>
                <p className="mt-3 text-sm text-[#6B7280]">
                  This certifies that
                </p>
                <h3 className="mt-1 text-3xl font-bold tracking-tight text-[#1F2937]">
                  {activeCert.studentName}
                </h3>
                <p className="mt-3 text-sm text-[#6B7280]">
                  has successfully completed the online curriculum for
                </p>
                <p className="mt-2 text-xl font-semibold text-[#374151]">
                  {activeCert.courseName}
                </p>

                <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#D5E1D7] pt-5 text-xs text-[#6B7280] sm:grid-cols-3">
                  <div>
                    <p className="font-semibold text-[#1F2937]">
                      {activeCert.instructor}
                    </p>
                    <p>Lead Instructor</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1F2937]">
                      {activeCert.completionDate}
                    </p>
                    <p>Date Awarded</p>
                  </div>
                  <div>
                    <p className="font-mono font-semibold text-[#1F2937]">
                      {activeCert.id}
                    </p>
                    <p>Certificate ID</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveCert(null)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    toast.success("Opening print dialog for PDF export");
                    window.print();
                  }}
                >
                  <Printer className="h-4 w-4" />
                  Print / Save PDF
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

