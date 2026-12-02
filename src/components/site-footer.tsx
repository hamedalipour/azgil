import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-pista-100 bg-white">
      <div className="container-x grid gap-8 py-10 text-sm md:grid-cols-3">
        <div>
          <p className="mb-2 text-base font-extrabold text-pista-700">ازگیل</p>
          <p className="leading-7 text-ink/70">فروشگاه اینترنتی خشکبار؛ برنج تارم و هاشمی، چای لاهیجان و بادام مامرا با ارسال سریع به سراسر ایران.</p>
        </div>
        <nav aria-label="دسترسی سریع">
          <p className="mb-2 font-bold">دسترسی سریع</p>
          <ul className="space-y-1 text-ink/70">
            <li><Link href="/category/rice" className="hover:text-pista-700">خرید برنج</Link></li>
            <li><Link href="/category/tea" className="hover:text-pista-700">خرید چای</Link></li>
            <li><Link href="/category/almond" className="hover:text-pista-700">خرید بادام</Link></li>
            <li><Link href="/blog" className="hover:text-pista-700">مقالات و راهنماها</Link></li>
          </ul>
        </nav>
        <div>
          <p className="mb-2 font-bold">خدمات مشتریان</p>
          <p className="leading-7 text-ink/70">ارسال رایگان برای سفارش‌های بالای ۱٬۵۰۰٬۰۰۰ تومان · پرداخت در محل · ضمانت اصل بودن کالا</p>
        </div>
      </div>
      <div className="border-t border-pista-100 py-4 text-center text-xs text-ink/50">© تمام حقوق برای فروشگاه ازگیل محفوظ است.</div>
    </footer>
  );
}
