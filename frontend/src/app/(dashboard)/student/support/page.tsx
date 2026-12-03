import type { Metadata } from "next";
import { UserSupportView } from "@/components/support/UserSupportView";

export const metadata: Metadata = {
  title: "Support & Helpdesk | Student",
  description: "Submit inquiry tickets and view support correspondence with Verdant Academy.",
};

export default function StudentSupportPage() {
  return <UserSupportView roleLabel="Student" />;
}

