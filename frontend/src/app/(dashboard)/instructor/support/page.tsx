import type { Metadata } from "next";
import { UserSupportView } from "@/components/support/UserSupportView";

export const metadata: Metadata = {
  title: "Support & Helpdesk | Instructor",
  description: "Submit inquiry tickets and view support correspondence with Verdant Academy.",
};

export default function InstructorSupportPage() {
  return <UserSupportView roleLabel="Instructor" />;
}

