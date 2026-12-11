import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cement Intelligence | داشبورد هوشمند کارخانه سیمان",
  description: "سامانه یکپارچه پایش و تحلیل عملکرد کارخانه‌های سیمان"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}