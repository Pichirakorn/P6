import type { Metadata } from "next";
import { Anuphan } from "next/font/google";
import "./globals.css";
import "@/styles/shell.css";
import "@/styles/dashboard.css";
import "@/styles/panel.css";
import "@/styles/surveys.css";
import "@/styles/rounds.css";
import "@/styles/import.css";
import "@/styles/results.css";
import "@/styles/issues.css";
import "@/styles/settings.css";
import "@/styles/reports.css";
import "@/styles/public.css";
import "@/styles/motion.css";

// Anuphan is the typeface used throughout the Figma design.
const anuphan = Anuphan({
  variable: "--font-anuphan",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "P6 - ข้อมูลสะท้อนกลับ",
  description: "Dashboard สำหรับข้อมูลสะท้อนกลับและแบบสำรวจ",
};

// The root layout holds what every page shares: font and styles. The sidebar and
// top bar come from app/(admin)/layout.tsx, so login and respondent pages go without them.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${anuphan.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
