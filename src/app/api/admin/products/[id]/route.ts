import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readJson } from "@/lib/admin/common";
import { adminRoute, errorResponse } from "@/lib/admin/route";
import { deleteAdminProduct, getAdminProduct, updateAdminProduct } from "@/lib/admin/products";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const product = getAdminProduct(getDb(), id);
    if (!product) return errorResponse(404, "کالا پیدا نشد.");
    return NextResponse.json({ ok: true, product });
  });
}

export async function PATCH(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const body = await readJson(request);
    if (!body) return errorResponse(400, "بدنهٔ درخواست باید یک شیء JSON باشد.");

    const result = updateAdminProduct(getDb(), id, body);
    if (!result.ok) {
      const missing = result.errors.includes("کالا پیدا نشد.");
      return errorResponse(missing ? 404 : 422, missing ? "کالا پیدا نشد." : "اطلاعات کالا معتبر نیست.", result.errors);
    }
    return NextResponse.json({ ok: true, product: result.data });
  });
}

/** حذف نرم: کالا غیرفعال می‌شود و از فروشگاه ناپدید می‌گردد. */
export async function DELETE(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const result = deleteAdminProduct(getDb(), id);
    if (!result.ok) return errorResponse(404, "کالا پیدا نشد.");
    return NextResponse.json({ ok: true, ...result.data });
  });
}
