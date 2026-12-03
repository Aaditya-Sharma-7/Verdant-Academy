import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/common/LegalDocumentView";
import { REFUND_POLICY } from "@/data/legal";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: REFUND_POLICY.subtitle,
  openGraph: {
    title: "Refund Policy | Verdant Academy",
    description: REFUND_POLICY.subtitle,
    type: "website",
  },
};

export default function RefundPolicyPage() {
  return <LegalDocumentView document={REFUND_POLICY} />;
}

