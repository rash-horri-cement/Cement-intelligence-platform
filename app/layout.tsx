import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ORBITA | Enterprise Intelligence Platform",
  description: "سامانه یکپارچه مدیریت، پایش و تحلیل هوشمند هلدینگ‌ها و شرکت‌های زیرمجموعه"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}