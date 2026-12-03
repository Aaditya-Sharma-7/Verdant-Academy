import Link from "next/link";
import { Mail, MapPin, Phone, Globe, Share2, MessageSquare } from "lucide-react";
import { BrandLogo } from "@/components/common/BrandLogo";
import { CurrencySwitcher } from "@/components/common/CurrencySwitcher";
import { SITE_CONFIG } from "@/config/site";

export function Footer() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-[#F9FAF9] text-[#374151]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Logo, description, social */}
          <div className="space-y-4">
            <BrandLogo />
            <p className="text-sm leading-relaxed text-[#6B7280]">
              A calm, practitioner-led learning platform built to help professionals develop practical skills and advance their careers at a sustainable pace.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={SITE_CONFIG.url}
                target="_blank"
                rel="noreferrer"
                aria-label="Verdant Academy Website"
                className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E7EB] bg-white text-[#6B7280] transition-colors hover:border-[#D5E1D7] hover:bg-[#EEF3EE] hover:text-[#3B5941]"
              >
                <Globe className="h-4 w-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Verdant Academy LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E7EB] bg-white text-[#6B7280] transition-colors hover:border-[#D5E1D7] hover:bg-[#EEF3EE] hover:text-[#3B5941]"
              >
                <Share2 className="h-4 w-4" />
              </a>
              <Link
                href="/contact"
                aria-label="Contact Verdant Academy"
                className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E5E7EB] bg-white text-[#6B7280] transition-colors hover:border-[#D5E1D7] hover:bg-[#EEF3EE] hover:text-[#3B5941]"
              >
                <MessageSquare className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#1F2937]">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5">
              {SITE_CONFIG.footerQuickLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-[#6B7280] transition-colors hover:text-[#6B8F71]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Support */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#1F2937]">
              Support
            </h3>
            <ul className="mt-4 space-y-2.5">
              {SITE_CONFIG.footerSupportLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-sm text-[#6B7280] transition-colors hover:text-[#6B8F71]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#1F2937]">
              Contact
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#6B7280]">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#6B8F71]" />
                <a
                  href={`mailto:${SITE_CONFIG.contact.email}`}
                  className="hover:text-[#6B8F71]"
                >
                  {SITE_CONFIG.contact.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#6B8F71]" />
                <span>{SITE_CONFIG.contact.phone}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6B8F71]" />
                <span>
                  {SITE_CONFIG.contact.addressLine1}
                  <br />
                  {SITE_CONFIG.contact.addressLine2}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#E5E7EB] pt-6 text-xs text-[#6B7280] sm:flex-row">
          <p>© {SITE_CONFIG.copyrightYear} {SITE_CONFIG.name}. All Rights Reserved.</p>
          <div className="flex items-center gap-3">
            <CurrencySwitcher />
            <p className="hidden sm:block">Natural Neutral &amp; Sage Green Learning Experience</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
