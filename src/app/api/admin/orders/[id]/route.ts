import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readJson } from "@/lib/admin/common";
import { adminRoute, errorResponse } from "@/lib/admin/route";
import { getAdminOrder, setAdminOrderStatus } from "@/lib/admin/orders";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const found = getAdminOrder(getDb(), id);
    if (!found) return errorResponse(404, "سفارش پیدا نشد.");
    return NextResponse.json({ ok: true, order: found.order, items: found.items });
  });
}

/** فقط وضعیت قابل تغییر است؛ اقلام و مبلغ سفارش پس از ثبت دست‌نخورده می‌مانند. */
export async function PATCH(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const body = await readJson(request);
    if (!body) return errorResponse(400, "بدنهٔ درخواست باید یک شیء JSON باشد.");

    const result = setAdminOrderStatus(getDb(), id, body.status);
    if (!result.ok) {
      const missing = result.errors.includes("سفارش پیدا نشد.");
      return errorResponse(missing ? 404 : 422, missing ? "سفارش پیدا نشد." : "وضعیت سفارش معتبر نیست.", result.errors);
    }
    return NextResponse.json({ ok: true, order: result.data });
  });
}
