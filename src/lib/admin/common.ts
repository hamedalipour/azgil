import type { AdminAuth } from "./auth.ts";
import { checkAdminAuth } from "./auth.ts";

/** بدنهٔ خطای یکدست: { ok: false, error, errors? } — هم‌شکل با روت‌های عمومی پروژه. */
export function errorBody(message: string, errors?: string[]): Record<string, unknown> {
  return errors && errors.length > 0 ? { ok: false, error: message, errors } : { ok: false, error: message };
}

export function guard(request: Request): AdminAuth {
  return checkAdminAuth(request.headers.get("authorization"));
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const body = await request.json().catch(() => null);
  if (body === null || typeof body !== "object" || Array.isArray(body)) return null;
  return body as Record<string, unknown>;
}

export function queryInt(url: URL, name: string, fallback: number, min: number, max: number): number {
  const raw = url.searchParams.get(name);
  const value = raw === null ? NaN : Number.parseInt(raw, 10);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function queryParam(url: URL, name: string): string {
  return (url.searchParams.get(name) ?? "").trim();
}
