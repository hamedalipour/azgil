import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ورود یا ثبت‌نام",
  description: "ورود به فروشگاه ازگیل با کد یک‌بارمصرف ایمیل؛ بدون رمز عبور.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="container-x py-10">
      <LoginForm next={next} />
    </div>
  );
}
