import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "ازگیل | خرید آنلاین برنج، چای و بادام", template: "%s | ازگیل" },
  description: "فروشگاه اینترنتی ازگیل؛ خرید برنج تارم و هاشمی، چای لاهیجان، بادام مامرا و درخشان، پسته و خشکبار تازه با ارسال سریع و ضمانت اصالت کالا.",
  keywords: ["خرید برنج", "برنج هاشمی", "برنج تارم", "خرید چای", "چای لاهیجان", "بادام مامرا", "خشکبار", "ازگیل"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "fa_IR", siteName: "ازگیل", title: "ازگیل | خرید آنلاین برنج، چای و بادام" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen bg-cream">
        <a href="#main" className="sr-only focus:not-sr-only">پرش به محتوا</a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
