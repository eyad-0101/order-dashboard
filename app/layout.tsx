import type { Metadata, Viewport } from "next";
import Providers from "./providers";
import "@/index.css";

export const metadata: Metadata = {
  title: "نظام تحصيل التوصيلات",
  description: "لوحة تحصيل التوصيلات والحسابات",
};

export const viewport: Viewport = {
  themeColor: "#123C3A",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
