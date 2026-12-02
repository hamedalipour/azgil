export function clientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded && forwarded.length > 0) return forwarded.split(",")[0]!.trim();
  return headers.get("x-real-ip");
}
