import type { DatabaseSync } from "node:sqlite";
import { all, one, run } from "../db.ts";
import { newId, nowSeconds } from "../otp-core.ts";
import {
  bad,
  ok,
  optBool,
  optInt,
  slugify,
  specsToJson,
  str,
  trimStr,
  uniqueSlug,
  MAX_PAGE_SIZE,
  type Result,
} from "./values.ts";

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  categoryName: string;
  price: number;
  oldPrice: number | null;
  unit: string;
  pack: string;
  origin: string;
  shortDescription: string;
  description: string;
  specs: string;
  score: number;
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: number;
};

const SELECT = `SELECT p.id, p.slug, p.name, p.category_id AS categoryId, COALESCE(c.name, '') AS categoryName,
       p.price, p.old_price AS oldPrice, p.unit, p.pack, p.origin,
       p.short_description AS shortDescription, p.description, p.specs, p.score, p.stock,
       p.is_featured AS isFeatured, p.is_active AS isActive, p.created_at AS createdAt
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`;

type ProductRow = Omit<AdminProduct, "isFeatured" | "isActive"> & { isFeatured: number; isActive: number };

function plain(row: ProductRow): AdminProduct {
  return { ...row, isFeatured: row.isFeatured === 1, isActive: row.isActive === 1 };
}

export type ProductQuery = {
  q?: string;
  categoryId?: string;
  active?: boolean | null;
  limit?: number;
  offset?: number;
};

export function listAdminProducts(
  db: DatabaseSync,
  query: ProductQuery = {},
): { items: AdminProduct[]; total: number; limit: number; offset: number } {
  const where: string[] = [];
  const params: unknown[] = [];

  const q = (query.q ?? "").trim().replace(/[%_]/g, "");
  if (q.length > 0) {
    const like = `%${q}%`;
    where.push("(p.name LIKE ? OR p.slug LIKE ? OR p.short_description LIKE ? OR p.origin LIKE ?)");
    params.push(like, like, like, like);
  }
  if (query.categoryId) {
    where.push("p.category_id = ?");
    params.push(query.categoryId);
  }
  if (typeof query.active === "boolean") {
    where.push("p.is_active = ?");
    params.push(query.active ? 1 : 0);
  }

  const clause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.trunc(query.limit ?? 20)));
  const offset = Math.max(0, Math.trunc(query.offset ?? 0));
  const total = one<{ c: number }>(db, `SELECT COUNT(*) AS c FROM products p ${clause}`, ...params)?.c ?? 0;
  const rows = all<ProductRow>(
    db,
    `${SELECT} ${clause} ORDER BY p.created_at DESC, p.name ASC LIMIT ? OFFSET ?`,
    ...params,
    limit,
    offset,
  );
  return { items: rows.map(plain), total, limit, offset };
}

export function getAdminProduct(db: DatabaseSync, idOrSlug: string): AdminProduct | null {
  const row = one<ProductRow>(db, `${SELECT} WHERE p.id = ? OR p.slug = ?`, idOrSlug, idOrSlug);
  return row ? plain(row) : null;
}

type ProductValues = Omit<AdminProduct, "id" | "categoryName" | "createdAt">;

/** ورودی خام API را به مقادیر قابل ذخیره تبدیل می‌کند؛ هم برای ساخت و هم برای ویرایش. */
function normalize(
  db: DatabaseSync,
  body: Record<string, unknown>,
  current: AdminProduct | null,
): Result<ProductValues> {
  const errors: string[] = [];
  const pick = (key: string) => (body[key] === undefined ? undefined : body[key]);

  const name = pick("name") !== undefined ? trimStr(body.name) : current?.name ?? "";
  if (name.length < 2 || name.length > 120) errors.push("نام کالا باید بین ۲ تا ۱۲۰ نویسه باشد.");

  const categoryId = pick("categoryId") !== undefined ? trimStr(body.categoryId) : current?.categoryId ?? "";
  if (categoryId.length === 0) {
    errors.push("دستهٔ کالا اجباری است.");
  } else if (!one(db, "SELECT id FROM categories WHERE id = ?", categoryId)) {
    errors.push("دستهٔ انتخاب‌شده وجود ندارد.");
  }

  const price = pick("price") !== undefined ? optInt(body.price) : current?.price;
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    errors.push("قیمت باید عدد صحیح و نامنفی باشد.");
  }

  const rawOldPrice = pick("oldPrice") !== undefined ? optInt(body.oldPrice) : current?.oldPrice;
  const oldPrice = rawOldPrice === null || rawOldPrice === undefined ? null : rawOldPrice;
  if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0)) {
    errors.push("قیمت قبلی باید عدد صحیح و نامنفی باشد.");
  }
  if (oldPrice !== null && typeof price === "number" && oldPrice <= price) {
    errors.push("قیمت قبلی باید بزرگ‌تر از قیمت فعلی باشد.");
  }

  const stock = pick("stock") !== undefined ? optInt(body.stock) : current?.stock ?? 0;
  if (typeof stock !== "number" || !Number.isFinite(stock) || stock < 0) {
    errors.push("موجودی باید عدد صحیح و نامنفی باشد.");
  }

  const score = pick("score") !== undefined ? optInt(body.score) : current?.score ?? 50;
  if (typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > 100) {
    errors.push("امتیاز باید عددی بین ۰ تا ۱۰۰ باشد.");
  }

  const specsValue = specsToJson(pick("specs"));
  if (specsValue === null) errors.push("مشخصات باید شیء یا JSON معتبر باشد.");
  const specs = typeof specsValue === "string" ? specsValue : current?.specs ?? "{}";

  const isFeatured = pick("isFeatured") !== undefined ? optBool(body.isFeatured) : current?.isFeatured ?? false;
  if (isFeatured === null || isFeatured === undefined) errors.push("isFeatured باید true یا false باشد.");
  const isActive = pick("isActive") !== undefined ? optBool(body.isActive) : current?.isActive ?? true;
  if (isActive === null || isActive === undefined) errors.push("isActive باید true یا false باشد.");

  const rawSlug = pick("slug") !== undefined ? trimStr(body.slug) : "";
  const baseSlug = rawSlug.length > 0 ? slugify(rawSlug, "product") : current?.slug ?? slugify(name, "product");
  const slug = uniqueSlug(db, "products", baseSlug, current?.id ?? null);

  if (errors.length > 0) return bad(...errors);

  return ok({
    slug,
    name,
    categoryId,
    price: price as number,
    oldPrice,
    unit: pick("unit") !== undefined ? trimStr(body.unit) : current?.unit ?? "کیلوگرم",
    pack: pick("pack") !== undefined ? trimStr(body.pack) : current?.pack ?? "",
    origin: pick("origin") !== undefined ? trimStr(body.origin) : current?.origin ?? "",
    shortDescription:
      pick("shortDescription") !== undefined ? trimStr(body.shortDescription) : current?.shortDescription ?? "",
    description: pick("description") !== undefined ? str(body.description) : current?.description ?? "",
    specs,
    score: score as number,
    stock: stock as number,
    isFeatured: isFeatured as boolean,
    isActive: isActive as boolean,
  });
}

export function createAdminProduct(db: DatabaseSync, body: Record<string, unknown>): Result<AdminProduct> {
  const values = normalize(db, body, null);
  if (!values.ok) return values;

  const id = newId("p_");
  const v = values.data;
  run(
    db,
    `INSERT INTO products (id, slug, name, category_id, price, old_price, unit, pack, origin,
                           short_description, description, specs, score, stock, is_featured, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    v.slug,
    v.name,
    v.categoryId,
    v.price,
    v.oldPrice,
    v.unit,
    v.pack,
    v.origin,
    v.shortDescription,
    v.description,
    v.specs,
    v.score,
    v.stock,
    v.isFeatured ? 1 : 0,
    v.isActive ? 1 : 0,
    nowSeconds(),
  );

  const created = getAdminProduct(db, id);
  return created ? ok(created) : bad<AdminProduct>("ساخت کالا انجام نشد.");
}

export function updateAdminProduct(
  db: DatabaseSync,
  id: string,
  body: Record<string, unknown>,
): Result<AdminProduct> {
  const current = getAdminProduct(db, id);
  if (!current) return bad<AdminProduct>("کالا پیدا نشد.");

  const values = normalize(db, body, current);
  if (!values.ok) return values;

  const v = values.data;
  run(
    db,
    `UPDATE products SET slug = ?, name = ?, category_id = ?, price = ?, old_price = ?, unit = ?, pack = ?,
            origin = ?, short_description = ?, description = ?, specs = ?, score = ?, stock = ?,
            is_featured = ?, is_active = ?
       WHERE id = ?`,
    v.slug,
    v.name,
    v.categoryId,
    v.price,
    v.oldPrice,
    v.unit,
    v.pack,
    v.origin,
    v.shortDescription,
    v.description,
    v.specs,
    v.score,
    v.stock,
    v.isFeatured ? 1 : 0,
    v.isActive ? 1 : 0,
    current.id,
  );

  const updated = getAdminProduct(db, current.id);
  return updated ? ok(updated) : bad<AdminProduct>("ویرایش کالا انجام نشد.");
}

/** حذف نرم: کالا از فروشگاه بیرون می‌رود ولی سفارش‌های قبلی‌اش سالم می‌مانند. */
export function deleteAdminProduct(db: DatabaseSync, id: string): Result<{ id: string; isActive: false }> {
  const current = getAdminProduct(db, id);
  if (!current) return bad<{ id: string; isActive: false }>("کالا پیدا نشد.");
  run(db, "UPDATE products SET is_active = 0 WHERE id = ?", current.id);
  return ok({ id: current.id, isActive: false });
}
