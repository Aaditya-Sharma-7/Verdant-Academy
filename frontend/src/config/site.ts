export const SITE_CONFIG = {
  name: "Verdant Academy",
  shortName: "Verdant",
  copyrightYear: 2026,
  tagline: "Learn New Skills. Build Your Future.",
  description:
    "Explore expert-led courses in web development, programming, UI/UX design, data science, and business. Develop practical skills at your own pace.",
  url: "https://verdantacademy.example",
  contact: {
    email: "support@verdantacademy.example",
    phone: "+1 (415) 555-0194",
    hours: "Monday – Friday, 9:00 AM – 5:30 PM PT",
    addressLine1: "420 Evergreen Commons, Suite 300",
    addressLine2: "Portland, OR 97205, United States",
  },
  navLinks: [
    { label: "Home", href: "/" },
    { label: "Courses", href: "/courses" },
    { label: "Categories", href: "/categories" },
    { label: "Instructors", href: "/instructors" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
  footerQuickLinks: [
    { label: "Home", href: "/" },
    { label: "Courses", href: "/courses" },
    { label: "Categories", href: "/categories" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
  footerSupportLinks: [
    { label: "Help Center", href: "/contact" },
    { label: "FAQ", href: "/faq" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms and Conditions", href: "/terms" },
    { label: "Refund Policy", href: "/refund-policy" },
  ],
} as const;

