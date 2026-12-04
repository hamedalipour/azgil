import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readJson } from "@/lib/admin/common";
import { adminRoute, errorResponse } from "@/lib/admin/route";
import { getAdminCustomer, updateAdminCustomer } from "@/lib/admin/customers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const found = getAdminCustomer(getDb(), id);
    if (!found) return errorResponse(404, "مشتری پیدا نشد.");
    return NextResponse.json({ ok: true, customer: found.customer, orders: found.orders });
  });
}

/** فقط نام نمایشی قابل ویرایش است؛ ایمیل و موبایل شناسهٔ ورود مشتری‌اند. */
export async function PATCH(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const body = await readJson(request);
    if (!body) return errorResponse(400, "بدنهٔ درخواست باید یک شیء JSON باشد.");

    const result = updateAdminCustomer(getDb(), id, body);
    if (!result.ok) {
      const missing = result.errors.includes("مشتری پیدا نشد.");
      return errorResponse(missing ? 404 : 422, missing ? "مشتری پیدا نشد." : "اطلاعات مشتری معتبر نیست.", result.errors);
    }
    return NextResponse.json({ ok: true, customer: result.data });
  });
}
