import type { Metadata } from "next";
import { AppProviders } from "@/providers/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Verdant Academy — Online Courses & Practical Skill Building",
    template: "%s | Verdant Academy",
  },
  description:
    "Explore expert-led courses in web development, programming, UI/UX design, data science, and business. Develop practical skills at your own pace.",
  openGraph: {
    title: "Verdant Academy — Online Courses & Practical Skill Building",
    description:
      "Explore expert-led courses, develop practical skills, and take the next step in your professional journey.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className="h-full antialiased font-sans"
    >
      <body className="flex min-h-full flex-col bg-white text-[#1F2937] dark:bg-[#121519] dark:text-[#F3F4F6] transition-colors duration-150">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
