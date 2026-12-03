export type FAQCategory =
  | "General"
  | "Courses"
  | "Payments"
  | "Student Account"
  | "Instructor Account"
  | "Certificates"
  | "Refunds";

export interface FAQItem {
  id: string;
  category: FAQCategory;
  question: string;
  answer: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  image: string;
}

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalDocument {
  title: string;
  subtitle: string;
  lastUpdated: string;
  disclaimer: string;
  sections: LegalSection[];
}

export interface Coupon {
  code: string;
  discountPercent: number;
  description: string;
}

