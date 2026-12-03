import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/common/LegalDocumentView";
import { TERMS_AND_CONDITIONS } from "@/data/legal";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: TERMS_AND_CONDITIONS.subtitle,
  openGraph: {
    title: "Terms & Conditions | Verdant Academy",
    description: TERMS_AND_CONDITIONS.subtitle,
    type: "website",
  },
};

export default function TermsPage() {
  return <LegalDocumentView document={TERMS_AND_CONDITIONS} />;
}

