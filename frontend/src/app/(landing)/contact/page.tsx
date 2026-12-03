import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/components/landing/contact/ContactForm";
import { FadeInView } from "@/components/common/animations/FadeInView";
import { StaggerGrid, StaggerItem } from "@/components/common/animations/StaggerGrid";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQ_ITEMS } from "@/data/faq";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach out to Verdant Academy support, browse office contact details, or explore common questions.",
  openGraph: {
    title: "Contact Us | Verdant Academy",
    description:
      "Reach out to Verdant Academy support, browse office contact details, or explore common questions.",
    type: "website",
  },
};

export default function ContactPage() {
  const quickFaqs = FAQ_ITEMS.slice(0, 4);

  return (
    <div className="min-h-screen bg-[#F9FAF9]">
      {/* Contact Hero */}
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Contact" }]}
          />
          <Badge className="mt-4 mb-2">Support &amp; Inquiries</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl">
            Get in Touch
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6B7280] sm:text-base">
            Whether you have questions about course syllabi, certificates, or becoming an instructor, our team is happy to help.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Contact Information */}
          <div className="lg:col-span-5">
            <StaggerGrid className="space-y-4">
              <StaggerItem>
                <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 transition-all duration-200 hover:border-[#D5E1D7] hover:shadow-xs">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-[#1F2937]">
                        Email Information
                      </h2>
                      <p className="mt-1 text-sm text-[#6B7280]">
                        General &amp; learner support:
                      </p>
                      <a
                        href="mailto:support@verdantacademy.example"
                        className="text-sm font-medium text-[#6B8F71] hover:underline"
                      >
                        support@verdantacademy.example
                      </a>
                    </div>
                  </div>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 transition-all duration-200 hover:border-[#D5E1D7] hover:shadow-xs">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                      <Phone className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-[#1F2937]">
                        Phone Information
                      </h2>
                      <p className="mt-1 text-sm text-[#6B7280]">
                        Monday – Friday, 9:00 AM – 5:30 PM PT
                      </p>
                      <p className="text-sm font-medium text-[#1F2937]">
                        +1 (415) 555-0194
                      </p>
                    </div>
                  </div>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 transition-all duration-200 hover:border-[#D5E1D7] hover:shadow-xs">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-[#1F2937]">
                        Office Address
                      </h2>
                      <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">
                        420 Evergreen Commons, Suite 300
                        <br />
                        Portland, OR 97205, United States
                      </p>
                    </div>
                  </div>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="rounded-[12px] border border-[#D5E1D7] bg-[#EEF3EE] p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#1F2937]">
                    <Clock className="h-4 w-4 text-[#6B8F71]" />
                    Typical Response Time
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#374151]">
                    We respond to learner inquiries within one business day and instructor partnership notes within 48 hours.
                  </p>
                </div>
              </StaggerItem>
            </StaggerGrid>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7">
            <FadeInView delay={0.1}>
              <ContactForm />
            </FadeInView>
          </div>
        </div>

        {/* Frequently Asked Questions Preview */}
        <section className="border-t border-[#E5E7EB] pt-12">
          <FadeInView>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-[#1F2937]">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 text-sm text-[#6B7280]">
                  Quick answers to the most common learner questions.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/faq">
                  Browse Full FAQ
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </FadeInView>

          <Accordion type="single" collapsible className="mt-6 space-y-3">
            {quickFaqs.map((faq) => (
              <AccordionItem key={faq.id} value={faq.id}>
                <AccordionTrigger>{faq.question}</AccordionTrigger>
                <AccordionContent>{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </div>
    </div>
  );
}
