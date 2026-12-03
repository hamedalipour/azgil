import Link from "next/link";

const SUGGESTIONS = [
  { href: "/category/rice", label: "برنج" },
  { href: "/category/tea", label: "چای" },
  { href: "/category/almond", label: "بادام" },
];

export default function NotFound() {
  return (
    <div className="container-x py-16">
      <div className="card mx-auto max-w-xl p-8 text-center">
        <p className="eyebrow">۴۰۴</p>
        <h1 className="mt-2 text-h2 font-extrabold text-bz-ink">این صفحه پیدا نشد</h1>
        <p className="mt-3 text-body text-bz-muted">
          ممکن است نشانی تغییر کرده باشد یا محصول از فروشگاه حذف شده باشد. از دسته‌های زیر ادامه دهید.
        </p>
        <ul className="mt-6 flex flex-wrap justify-center gap-3">
          {SUGGESTIONS.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="btn-outline">{item.label}</Link>
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <Link href="/" className="btn-primary">بازگشت به فروشگاه</Link>
        </div>
      </div>
    </div>
  );
}
