import type { Metadata, Viewport } from "next";
import { Lalezar, Readex_Pro } from "next/font/google";
import "./globals.css";

const display = Lalezar({ subsets: ["arabic", "latin"], weight: "400", variable: "--font-display", display: "swap" });
const body = Readex_Pro({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "منيو كرسبو فرايد تشيكن | CRISPO",
  description: "منيو كرسبو فرايد تشيكن في مدينة السادات: باكت فراخ، برجر فراخ ولحمة، شاورما وبوكسات. اختار واطلب على واتساب.",
  icons: { icon: "/icon.png", apple: "/icon.png" },
  openGraph: { title: "منيو كرسبو فرايد تشيكن", description: "مقرمشة من أول قطمة. اطلب على واتساب.", images: ["/img/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#0f0d0c", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
