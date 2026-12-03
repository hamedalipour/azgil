import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-bz-line bg-white">
      <div className="container-x grid gap-8 py-10 text-sm md:grid-cols-3">
        <div>
          <p className="mb-2 text-base font-extrabold text-bz-accent">ازگیل</p>
          <p className="leading-7 text-bz-muted">فروشگاه اینترنتی خشکبار؛ برنج تارم و هاشمی، چای لاهیجان و بادام مامرا با ارسال سریع به سراسر ایران.</p>
        </div>
        <nav aria-label="دسترسی سریع">
          <p className="mb-2 font-bold">دسترسی سریع</p>
          <ul className="space-y-1 text-bz-muted">
            <li><Link href="/category/rice" className="hover:text-bz-accent">خرید برنج</Link></li>
            <li><Link href="/category/tea" className="hover:text-bz-accent">خرید چای</Link></li>
            <li><Link href="/category/almond" className="hover:text-bz-accent">خرید بادام</Link></li>
            <li><Link href="/blog" className="hover:text-bz-accent">مقالات و راهنماها</Link></li>
          </ul>
        </nav>
        <div>
          <p className="mb-2 font-bold">خدمات مشتریان</p>
          <p className="leading-7 text-bz-muted">ارسال رایگان برای سفارش‌های بالای ۱٬۵۰۰٬۰۰۰ تومان · پرداخت در محل · ضمانت اصل بودن کالا</p>
        </div>
      </div>
      <div className="border-t border-bz-line py-4 text-center text-caption text-bz-muted">© تمام حقوق برای فروشگاه ازگیل محفوظ است.</div>
    </footer>
  );
}
