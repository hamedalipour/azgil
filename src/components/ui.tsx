import Link from "next/link";
import { money } from "@/lib/format";
import type { CategoryRow, ProductRow } from "@/lib/catalog";

const KIND: Record<string, string> = {
  rice: "rice", "rice-tarom": "rice", "rice-hashemi": "rice", "rice-imported": "rice",
  tea: "tea", "tea-black": "tea", "tea-green": "tea",
  almond: "almond", "almond-mamra": "almond", "almond-ground": "almond",
  pistachio: "nuts", "dried-fruit": "raisin", nuts: "nuts",
};

const PALETTE: Record<string, [string, string]> = {
  rice: ["#eef3e2", "#c9d9a8"],
  tea: ["#e8f0e3", "#9dbb8e"],
  almond: ["#f7ece0", "#dcb98f"],
  nuts: ["#f5eee2", "#cbb28c"],
  raisin: ["#f4e9e4", "#c69988"],
  default: ["#f2f7ef", "#c8ddb8"],
};

export function Thumb({ kind, seed, label, className = "" }: { kind: string; seed: string; label?: string; className?: string }) {
  const [light, dark] = PALETTE[kind] ?? PALETTE.default;
  const gid = `g${seed.replace(/[^a-zA-Z0-9]/g, "")}`;
  const dots = Array.from({ length: 14 }).map((_, i) => ({
    x: 12 + ((i * 43) % 98),
    y: 14 + ((i * 61) % 92),
    r: 2 + (i % 3),
  }));
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={label ?? "تصویر محصول"} className={className}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={light} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="16" fill={`url(#${gid})`} />
      <g fill="#6f8a52" opacity="0.45">
        {dots.map((d, i) => (
          <ellipse key={i} cx={d.x} cy={d.y} rx={d.r + 1.4} ry={d.r * 0.7} />
        ))}
      </g>
    </svg>
  );
}

export function ProductCard({ product }: { product: ProductRow }) {
  const kind = KIND[product.categorySlug] ?? "default";
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-pista-100 bg-white">
      <Link href={`/product/${product.slug}`} aria-label={product.name}>
        <Thumb kind={kind} seed={product.slug} label={product.name} className="h-40 w-full" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs text-ink/50">
          {product.categoryName}
          {product.origin ? ` · ${product.origin}` : ""}
        </p>
        <h3 className="text-sm font-bold leading-6">
          <Link href={`/product/${product.slug}`} className="hover:text-pista-700">{product.name}</Link>
        </h3>
        <p className="flex-1 text-xs leading-6 text-ink/60">{product.shortDescription}</p>
        <div className="flex items-center justify-between">
          <span className="text-sm font-extrabold text-pista-700">{money(product.price)}</span>
          {product.oldPrice ? <s className="text-xs text-ink/40">{money(product.oldPrice)}</s> : null}
        </div>
        <Link href={`/product/${product.slug}`} className="btn-outline w-full py-2 text-xs">مشاهده و خرید</Link>
      </div>
    </article>
  );
}

export function CategoryTile({ category }: { category: CategoryRow }) {
  return (
    <Link href={`/category/${category.slug}`} className="flex items-center gap-3 rounded-2xl border border-pista-100 bg-white p-4 hover:border-pista-500">
      <Thumb kind={KIND[category.slug] ?? "default"} seed={category.slug} className="h-12 w-12" />
      <span className="flex-1">
        <span className="block text-sm font-bold">{category.name}</span>
        <span className="block text-xs text-ink/50">{category.productCount} کالا</span>
      </span>
    </Link>
  );
}

export function SectionTitle({ title, subtitle, href }: { title: string; subtitle?: string; href?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-lg font-extrabold text-pista-700">{title}</h2>
        {subtitle ? <p className="mt-1 text-xs text-ink/60">{subtitle}</p> : null}
      </div>
      {href ? <Link href={href} className="text-xs font-bold text-pista-600 hover:underline">مشاهده همه</Link> : null}
    </div>
  );
}
