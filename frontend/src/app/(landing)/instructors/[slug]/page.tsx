import { notFound } from "next/navigation";
import Image from "next/image";
import type { Metadata } from "next";
import {
  Award,
  BookOpen,
  Briefcase,
  Globe,
  MapPin,
  Share2,
  Users,
} from "lucide-react";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { RatingStars } from "@/components/common/RatingStars";
import { Badge } from "@/components/ui/badge";
import { CourseCard } from "@/components/landing/courses/CourseCard";
import {
  getAllInstructors,
  getInstructorBySlug,
} from "@/lib/services/instructor.service";
import { getCoursesByInstructor } from "@/lib/services/course.service";
import { getReviewsByInstructorSlug } from "@/data/reviews";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllInstructors().map((inst) => ({ slug: inst.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const instructor = getInstructorBySlug(slug);
  if (!instructor) return { title: "Instructor Not Found" };

  return {
    title: `${instructor.name} — ${instructor.title}`,
    description: instructor.shortBio,
    openGraph: {
      title: `${instructor.name} — ${instructor.title} | Verdant Academy`,
      description: instructor.shortBio,
      type: "profile",
    },
  };
}

export default async function InstructorProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const instructor = getInstructorBySlug(slug);
  if (!instructor) notFound();

  const courses = getCoursesByInstructor(instructor.slug);
  const reviews = getReviewsByInstructorSlug(instructor.slug);

  return (
    <div className="min-h-screen bg-[#F9FAF9]">
      {/* Profile Cover & Header */}
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="h-36 w-full border-b border-[#D5E1D7] bg-[#EEF3EE] sm:h-44">
          <div className="mx-auto flex h-full max-w-7xl items-start px-4 pt-6 sm:px-6 lg:px-8">
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Instructors", href: "/instructors" },
                { label: instructor.name },
              ]}
            />
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
          <div className="-mt-14 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <Image
                src={instructor.image}
                alt={instructor.name}
                width={112}
                height={112}
                className="h-28 w-28 rounded-full border-4 border-white bg-[#EEF3EE] object-cover shadow-sm"
              />
              <div className="space-y-1.5 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{instructor.specialty}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-[#6B7280]">
                    <MapPin className="h-3.5 w-3.5 text-[#6B8F71]" />
                    {instructor.location}
                  </span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                  {instructor.name}
                </h1>
                <p className="text-sm font-medium text-[#6B7280] sm:text-base">
                  {instructor.title}
                </p>
              </div>
            </div>

            {/* Social Links */}
            <div className="flex flex-wrap items-center gap-2">
              {instructor.socialLinks.website && (
                <a
                  href={instructor.socialLinks.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#374151] transition-colors hover:border-[#D5E1D7] hover:bg-[#F9FAF9]"
                >
                  <Globe className="h-3.5 w-3.5 text-[#6B8F71]" />
                  Website
                </a>
              )}
              {instructor.socialLinks.linkedin && (
                <a
                  href={instructor.socialLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#374151] transition-colors hover:border-[#D5E1D7] hover:bg-[#F9FAF9]"
                >
                  <Share2 className="h-3.5 w-3.5 text-[#6B8F71]" />
                  LinkedIn
                </a>
              )}
              {instructor.socialLinks.github && (
                <a
                  href={instructor.socialLinks.github}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#374151] transition-colors hover:border-[#D5E1D7] hover:bg-[#F9FAF9]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#6B8F71]" />
                  GitHub
                </a>
              )}
            </div>
          </div>

          {/* Key Instructor Stats */}
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-4">
              <p className="text-xs text-[#6B7280]">Instructor Rating</p>
              <div className="mt-1 flex items-center gap-2">
                <RatingStars rating={instructor.rating} size="md" />
              </div>
            </div>
            <div className="rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-4">
              <p className="text-xs text-[#6B7280]">Total Students</p>
              <p className="mt-1 flex items-center gap-2 text-xl font-bold text-[#1F2937]">
                <Users className="h-4 w-4 text-[#6B8F71]" />
                {instructor.studentsCount.toLocaleString()}
              </p>
            </div>
            <div className="rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-4">
              <p className="text-xs text-[#6B7280]">Published Courses</p>
              <p className="mt-1 flex items-center gap-2 text-xl font-bold text-[#1F2937]">
                <BookOpen className="h-4 w-4 text-[#6B8F71]" />
                {courses.length}
              </p>
            </div>
            <div className="rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-4">
              <p className="text-xs text-[#6B7280]">Experience</p>
              <p className="mt-1 flex items-center gap-2 text-xl font-bold text-[#1F2937]">
                <Briefcase className="h-4 w-4 text-[#6B8F71]" />
                {instructor.experienceYears}+ Years
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Biography, Skills, Courses & Reviews */}
      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 sm:p-8 lg:col-span-8">
            <h2 className="text-xl font-bold text-[#1F2937]">Biography</h2>
            <div className="space-y-3 text-sm leading-relaxed text-[#374151] sm:text-base">
              {instructor.biography.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="space-y-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 lg:col-span-4">
            <div>
              <h2 className="text-base font-bold text-[#1F2937]">
                Core Skills &amp; Focus
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {instructor.skills.map((skill) => (
                  <Badge key={skill} variant="outline">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E5E7EB] pt-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1F2937]">
                <Award className="h-4 w-4 text-[#6B8F71]" />
                Background Highlights
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                {instructor.experienceSummary}
              </p>
            </div>
          </div>
        </div>

        {/* Instructor Courses */}
        <section>
          <h2 className="text-2xl font-bold text-[#1F2937]">
            Courses by {instructor.name}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </section>

        {/* Student Reviews */}
        <section>
          <h2 className="text-2xl font-bold text-[#1F2937]">
            Student Reviews ({reviews.length})
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-[12px] border border-[#E5E7EB] bg-white p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Image
                      src={rev.studentImage}
                      alt={rev.studentName}
                      width={40}
                      height={40}
                      className="h-10 w-10 rounded-full border border-[#E5E7EB] bg-[#EEF3EE] object-cover"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#1F2937]">
                        {rev.studentName}
                      </p>
                      <p className="text-xs text-[#6B8F71]">{rev.courseTitle}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <RatingStars rating={rev.rating} showValue={false} size="sm" />
                    <p className="mt-0.5 text-xs text-[#6B7280]">{rev.date}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#374151]">
                  {rev.comment}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

