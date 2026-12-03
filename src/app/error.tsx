"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-x py-16">
      <div className="card mx-auto max-w-xl p-8 text-center" role="alert">
        <h1 className="text-h2 font-extrabold text-bz-ink">خطایی رخ داد</h1>
        <p className="mt-3 text-body text-bz-muted">
          این صفحه بارگذاری نشد. یک‌بار دیگر تلاش کنید؛ اگر مشکل ادامه داشت صفحه را دوباره باز کنید یا با پشتیبانی تماس بگیرید.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => reset()} className="btn-primary">
            تلاش دوباره
          </button>
          <Link href="/" className="btn-outline">بازگشت به فروشگاه</Link>
        </div>
      </div>
    </div>
  );
}
