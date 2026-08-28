import { Cairo } from "next/font/google";
import "./globals.css";
import { ReactNode } from "react";

const cairo = Cairo({ subsets: ["arabic", "latin"] });

export const metadata = {
  title: "تحصيل الاوردرات",
  description: "Dashboard for tracking delivery orders",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="ar" dir="rtl" className={cairo.className}>
      <body className="bg-gray-50">{children}</body>
    </html>
  );
}
