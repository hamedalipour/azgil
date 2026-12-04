import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readJson } from "@/lib/admin/common";
import { adminRoute, errorResponse } from "@/lib/admin/route";
import { deleteAdminCategory, getAdminCategory, updateAdminCategory } from "@/lib/admin/categories";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const category = getAdminCategory(getDb(), id);
    if (!category) return errorResponse(404, "دسته پیدا نشد.");
    return NextResponse.json({ ok: true, category });
  });
}

export async function PATCH(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const body = await readJson(request);
    if (!body) return errorResponse(400, "بدنهٔ درخواست باید یک شیء JSON باشد.");

    const result = updateAdminCategory(getDb(), id, body);
    if (!result.ok) {
      const missing = result.errors.includes("دسته پیدا نشد.");
      return errorResponse(missing ? 404 : 422, missing ? "دسته پیدا نشد." : "اطلاعات دسته معتبر نیست.", result.errors);
    }
    return NextResponse.json({ ok: true, category: result.data });
  });
}

export async function DELETE(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const result = deleteAdminCategory(getDb(), id);
    if (!result.ok) {
      const missing = result.errors.includes("دسته پیدا نشد.");
      return errorResponse(missing ? 404 : 409, result.errors[0] ?? "حذف دسته انجام نشد.", result.errors);
    }
    return NextResponse.json({ ok: true, ...result.data });
  });
}
