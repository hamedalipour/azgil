import type { DatabaseSync } from "node:sqlite";
import { all, one, run } from "../db.ts";
import { newId, nowSeconds } from "../otp-core.ts";
import { bad, ok, optBool, optInt, slugify, str, trimStr, uniqueSlug, MAX_PAGE_SIZE, type Result } from "./values.ts";

export type AdminPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  keywords: string;
  cover: string;
  publishedAt: number;
  isPublished: boolean;
};

const SELECT = `SELECT id, slug, title, excerpt, body, keywords, cover,
       published_at AS publishedAt, is_published AS isPublished
  FROM posts`;

type PostRow = Omit<AdminPost, "isPublished"> & { isPublished: number };

function plain(row: PostRow): AdminPost {
  return { ...row, isPublished: row.isPublished === 1 };
}

export type PostQuery = { q?: string; published?: boolean | null; limit?: number; offset?: number };

export function listAdminPosts(
  db: DatabaseSync,
  query: PostQuery = {},
): { items: AdminPost[]; total: number; limit: number; offset: number } {
  const where: string[] = [];
  const params: unknown[] = [];

  const q = (query.q ?? "").trim().replace(/[%_]/g, "");
  if (q.length > 0) {
    const like = `%${q}%`;
    where.push("(title LIKE ? OR excerpt LIKE ? OR keywords LIKE ?)");
    params.push(like, like, like);
  }
  if (typeof query.published === "boolean") {
    where.push("is_published = ?");
    params.push(query.published ? 1 : 0);
  }

  const clause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.trunc(query.limit ?? 20)));
  const offset = Math.max(0, Math.trunc(query.offset ?? 0));
  const total = one<{ c: number }>(db, `SELECT COUNT(*) AS c FROM posts ${clause}`, ...params)?.c ?? 0;
  const rows = all<PostRow>(
    db,
    `${SELECT} ${clause} ORDER BY published_at DESC, title ASC LIMIT ? OFFSET ?`,
    ...params,
    limit,
    offset,
  );
  return { items: rows.map(plain), total, limit, offset };
}

export function getAdminPost(db: DatabaseSync, idOrSlug: string): AdminPost | null {
  const row = one<PostRow>(db, `${SELECT} WHERE id = ? OR slug = ?`, idOrSlug, idOrSlug);
  return row ? plain(row) : null;
}

function autoExcerpt(body: string): string {
  const text = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > 160 ? `${text.slice(0, 157)}…` : text;
}

type PostValues = Omit<AdminPost, "id">;

function normalize(
  db: DatabaseSync,
  body: Record<string, unknown>,
  current: AdminPost | null,
): Result<PostValues> {
  const errors: string[] = [];
  const pick = (key: string) => (body[key] === undefined ? undefined : body[key]);

  const title = pick("title") !== undefined ? trimStr(body.title) : current?.title ?? "";
  if (title.length < 3 || title.length > 160) errors.push("عنوان مطلب باید بین ۳ تا ۱۶۰ نویسه باشد.");

  const bodyText = pick("body") !== undefined ? str(body.body) : current?.body ?? "";
  const excerpt =
    pick("excerpt") !== undefined ? trimStr(body.excerpt) : current?.excerpt ?? autoExcerpt(bodyText);

  const rawSlug = pick("slug") !== undefined ? trimStr(body.slug) : "";
  const baseSlug = rawSlug.length > 0 ? slugify(rawSlug, "post") : current?.slug ?? slugify(title, "post");
  const slug = uniqueSlug(db, "posts", baseSlug, current?.id ?? null);

  const isPublished = pick("isPublished") !== undefined ? optBool(body.isPublished) : current?.isPublished ?? true;
  if (isPublished === null || isPublished === undefined) errors.push("isPublished باید true یا false باشد.");

  const publishedAt = pick("publishedAt") !== undefined ? optInt(body.publishedAt) : current?.publishedAt ?? nowSeconds();
  if (typeof publishedAt !== "number" || !Number.isFinite(publishedAt) || publishedAt < 0) {
    errors.push("زمان انتشار باید عدد صحیح (ثانیهٔ یونیکس) باشد.");
  }

  if (errors.length > 0) return bad(...errors);

  return ok({
    slug,
    title,
    excerpt,
    body: bodyText,
    keywords: pick("keywords") !== undefined ? trimStr(body.keywords) : current?.keywords ?? "",
    cover: pick("cover") !== undefined ? trimStr(body.cover) : current?.cover ?? "",
    publishedAt: publishedAt as number,
    isPublished: isPublished as boolean,
  });
}

export function createAdminPost(db: DatabaseSync, body: Record<string, unknown>): Result<AdminPost> {
  const values = normalize(db, body, null);
  if (!values.ok) return values;

  const id = newId("post_");
  const v = values.data;
  run(
    db,
    `INSERT INTO posts (id, slug, title, excerpt, body, keywords, cover, published_at, is_published)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    v.slug,
    v.title,
    v.excerpt,
    v.body,
    v.keywords,
    v.cover,
    v.publishedAt,
    v.isPublished ? 1 : 0,
  );

  const created = getAdminPost(db, id);
  return created ? ok(created) : bad<AdminPost>("ساخت مطلب انجام نشد.");
}

export function updateAdminPost(db: DatabaseSync, id: string, body: Record<string, unknown>): Result<AdminPost> {
  const current = getAdminPost(db, id);
  if (!current) return bad<AdminPost>("مطلب پیدا نشد.");

  const values = normalize(db, body, current);
  if (!values.ok) return values;

  const v = values.data;
  run(
    db,
    `UPDATE posts SET slug = ?, title = ?, excerpt = ?, body = ?, keywords = ?, cover = ?,
            published_at = ?, is_published = ? WHERE id = ?`,
    v.slug,
    v.title,
    v.excerpt,
    v.body,
    v.keywords,
    v.cover,
    v.publishedAt,
    v.isPublished ? 1 : 0,
    current.id,
  );

  const updated = getAdminPost(db, current.id);
  return updated ? ok(updated) : bad<AdminPost>("ویرایش مطلب انجام نشد.");
}

export function deleteAdminPost(db: DatabaseSync, id: string): Result<{ id: string }> {
  const current = getAdminPost(db, id);
  if (!current) return bad<{ id: string }>("مطلب پیدا نشد.");
  run(db, "DELETE FROM posts WHERE id = ?", current.id);
  return ok({ id: current.id });
}
