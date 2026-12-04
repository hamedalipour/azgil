import type { DatabaseSync } from "node:sqlite";
import { all, one, run } from "../db.ts";
import { newId } from "../otp-core.ts";
import { bad, ok, optInt, slugify, trimStr, uniqueSlug, type Result } from "./values.ts";

export type AdminCategory = {
  id: string;
  slug: string;
  name: string;
  parentId: string | null;
  description: string;
  sort: number;
  productCount: number;
};

const SELECT = `SELECT c.id, c.slug, c.name, c.parent_id AS parentId, c.description, c.sort,
       (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS productCount
  FROM categories c`;

export function listAdminCategories(db: DatabaseSync): AdminCategory[] {
  return all<AdminCategory>(db, `${SELECT} ORDER BY c.sort ASC, c.name ASC`);
}

export function getAdminCategory(db: DatabaseSync, idOrSlug: string): AdminCategory | null {
  return one<AdminCategory>(db, `${SELECT} WHERE c.id = ? OR c.slug = ?`, idOrSlug, idOrSlug);
}

type CategoryValues = { slug: string; name: string; parentId: string | null; description: string; sort: number };

function normalize(
  db: DatabaseSync,
  body: Record<string, unknown>,
  current: AdminCategory | null,
): Result<CategoryValues> {
  const errors: string[] = [];
  const pick = (key: string) => (body[key] === undefined ? undefined : body[key]);

  const name = pick("name") !== undefined ? trimStr(body.name) : current?.name ?? "";
  if (name.length < 2 || name.length > 80) errors.push("نام دسته باید بین ۲ تا ۸۰ نویسه باشد.");

  const rawParent = pick("parentId") !== undefined ? trimStr(body.parentId) : current?.parentId ?? "";
  const parentId = rawParent.length > 0 ? rawParent : null;
  if (parentId !== null) {
    if (parentId === current?.id) {
      errors.push("یک دسته نمی‌تواند والد خودش باشد.");
    } else if (!one(db, "SELECT id FROM categories WHERE id = ?", parentId)) {
      errors.push("دستهٔ والد وجود ندارد.");
    }
  }

  const sort = pick("sort") !== undefined ? optInt(body.sort) : current?.sort ?? 0;
  if (typeof sort !== "number" || !Number.isFinite(sort)) errors.push("ترتیب نمایش باید عدد صحیح باشد.");

  const rawSlug = pick("slug") !== undefined ? trimStr(body.slug) : "";
  const baseSlug = rawSlug.length > 0 ? slugify(rawSlug, "cat") : current?.slug ?? slugify(name, "cat");
  const slug = uniqueSlug(db, "categories", baseSlug, current?.id ?? null);

  if (errors.length > 0) return bad(...errors);

  return ok({
    slug,
    name,
    parentId,
    description: pick("description") !== undefined ? trimStr(body.description) : current?.description ?? "",
    sort: sort as number,
  });
}

export function createAdminCategory(db: DatabaseSync, body: Record<string, unknown>): Result<AdminCategory> {
  const values = normalize(db, body, null);
  if (!values.ok) return values;

  const id = newId("c_");
  const v = values.data;
  run(
    db,
    "INSERT INTO categories (id, slug, name, parent_id, description, sort) VALUES (?, ?, ?, ?, ?, ?)",
    id,
    v.slug,
    v.name,
    v.parentId,
    v.description,
    v.sort,
  );

  const created = getAdminCategory(db, id);
  return created ? ok(created) : bad<AdminCategory>("ساخت دسته انجام نشد.");
}

export function updateAdminCategory(
  db: DatabaseSync,
  id: string,
  body: Record<string, unknown>,
): Result<AdminCategory> {
  const current = getAdminCategory(db, id);
  if (!current) return bad<AdminCategory>("دسته پیدا نشد.");

  const values = normalize(db, body, current);
  if (!values.ok) return values;

  const v = values.data;
  run(
    db,
    "UPDATE categories SET slug = ?, name = ?, parent_id = ?, description = ?, sort = ? WHERE id = ?",
    v.slug,
    v.name,
    v.parentId,
    v.description,
    v.sort,
    current.id,
  );

  const updated = getAdminCategory(db, current.id);
  return updated ? ok(updated) : bad<AdminCategory>("ویرایش دسته انجام نشد.");
}

/** دستهٔ دارای کالا یا زیردسته حذف نمی‌شود تا کالاها بی‌دسته نمانند. */
export function deleteAdminCategory(db: DatabaseSync, id: string): Result<{ id: string }> {
  const current = getAdminCategory(db, id);
  if (!current) return bad<{ id: string }>("دسته پیدا نشد.");

  if (current.productCount > 0) {
    return bad<{ id: string }>("این دسته کالا دارد؛ اول کالاها را جابه‌جا یا غیرفعال کنید.");
  }
  const children = one<{ c: number }>(db, "SELECT COUNT(*) AS c FROM categories WHERE parent_id = ?", current.id);
  if ((children?.c ?? 0) > 0) {
    return bad<{ id: string }>("این دسته زیردسته دارد؛ اول زیردسته‌ها را حذف یا جابه‌جا کنید.");
  }

  run(db, "DELETE FROM categories WHERE id = ?", current.id);
  return ok({ id: current.id });
}
