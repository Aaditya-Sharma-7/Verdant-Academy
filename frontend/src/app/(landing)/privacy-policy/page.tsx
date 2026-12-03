import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/common/LegalDocumentView";
import { PRIVACY_POLICY } from "@/data/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: PRIVACY_POLICY.subtitle,
  openGraph: {
    title: "Privacy Policy | Verdant Academy",
    description: PRIVACY_POLICY.subtitle,
    type: "website",
  },
};

export default function PrivacyPolicyPage() {
  return <LegalDocumentView document={PRIVACY_POLICY} />;
}

