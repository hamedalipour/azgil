import type { DatabaseSync } from "node:sqlite";
import { one } from "../db.ts";

export type Result<T> = { ok: true; data: T } | { ok: false; errors: string[] };

export const MAX_PAGE_SIZE = 100;

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function bad<T>(...errors: string[]): Result<T> {
  return { ok: false, errors };
}

export function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

export function trimStr(value: unknown): string {
  return str(value).trim();
}

/** عدد صحیح؛ undefined یعنی «فرستاده نشده»، null یعنی «خالی کن». */
export function optInt(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const parsed = typeof value === "number" ? value : Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : NaN;
}

export function optBool(value: unknown): boolean | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  const raw = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(raw)) return true;
  if (["false", "0", "no", "off"].includes(raw)) return false;
  return null;
}

/** شناسهٔ خوانا از متن لاتین؛ اگر چیزی نماند، پیشوند + بخش تصادفی. */
export function slugify(raw: string, prefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  if (cleaned.length > 0) return cleaned;
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

/** اسلاگ یکتا در جدول؛ در صورت تکرار پسوند شماره اضافه می‌کند. */
export function uniqueSlug(
  db: DatabaseSync,
  table: "products" | "categories" | "posts",
  base: string,
  ignoreId: string | null = null,
): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const row = one<{ id: string }>(db, `SELECT id FROM ${table} WHERE slug = ?`, slug);
    if (!row || row.id === ignoreId) return slug;
  }
  return `${base}-${Math.random().toString(36).slice(2, 8)}`;
}

/** مشخصات کالا به صورت JSON تخت ذخیره می‌شود؛ شیء هم پذیرفته می‌شود. */
export function specsToJson(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return "{}";
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return parsed !== null && typeof parsed === "object" ? JSON.stringify(parsed) : "{}";
    } catch {
      return null;
    }
  }
  if (typeof value === "object" && !Array.isArray(value)) {
    const flat: Record<string, string> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      flat[key] = str(item);
    }
    return JSON.stringify(flat);
  }
  return null;
}
