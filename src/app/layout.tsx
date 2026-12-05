import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const vazirmatn = localFont({
  src: [
    { path: "../../public/fonts/Vazirmatn-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/Vazirmatn-Medium.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/Vazirmatn-Bold.woff2", weight: "700", style: "normal" },
    { path: "../../public/fonts/Vazirmatn-ExtraBold.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
  fallback: ["IRANSansX", "IRANSans", "Segoe UI", "Tahoma", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "ازگیل | خرید آنلاین برنج، چای و بادام", template: "%s | ازگیل" },
  description: "فروشگاه اینترنتی ازگیل؛ خرید برنج تارم و هاشمی، چای لاهیجان، بادام مامرا و درخشان، پسته و خشکبار تازه با ارسال سریع و ضمانت اصالت کالا.",
  keywords: ["خرید برنج", "برنج هاشمی", "برنج تارم", "خرید چای", "چای لاهیجان", "بادام مامرا", "خشکبار", "ازگیل"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "ازگیل",
    title: "ازگیل | خرید آنلاین برنج، چای و بادام",
    description: "خشکبار تازه با ارسال سریع؛ برنج تارم و هاشمی، چای لاهیجان، بادام مامرا و پسته در ازگیل.",
    images: [
      {
        url: "/stock/rice-hero.jpg",
        width: 1200,
        height: 900,
        alt: "برنج و خشکبار ازگیل",
      },
    ],
  },
  robots: { index: true, follow: true },
  // برای تأیید اینکه بعد از deploy نسخهٔ جدید واقعاً سرو می‌شود (workflow گیت‌هاب)
  other: { "build-id": process.env.NEXT_PUBLIC_BUILD_ID ?? "dev" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="min-h-screen bg-bz-bg">
        <a href="#main" className="sr-only focus:not-sr-only">پرش به محتوا</a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
