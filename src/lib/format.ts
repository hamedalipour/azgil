const FA_DIGITS = ["۰","۱","۲","۳","۴","۵","۶","۷","۸","۹"];

export function toFa(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

export function faNum(n: number): string {
  return toFa(Math.round(n).toLocaleString("en-US"));
}

export function money(toman: number): string {
  return `${faNum(toman)} تومان`;
}

export function faDate(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000);
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "long" }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export const FREE_SHIPPING_THRESHOLD = 1500000;
export const SHIPPING_COST = 79000;

export function shippingFor(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_COST;
}
