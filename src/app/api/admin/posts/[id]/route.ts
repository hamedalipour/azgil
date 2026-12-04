import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readJson } from "@/lib/admin/common";
import { adminRoute, errorResponse } from "@/lib/admin/route";
import { deleteAdminPost, getAdminPost, updateAdminPost } from "@/lib/admin/posts";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const post = getAdminPost(getDb(), id);
    if (!post) return errorResponse(404, "مطلب پیدا نشد.");
    return NextResponse.json({ ok: true, post });
  });
}

export async function PATCH(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const body = await readJson(request);
    if (!body) return errorResponse(400, "بدنهٔ درخواست باید یک شیء JSON باشد.");

    const result = updateAdminPost(getDb(), id, body);
    if (!result.ok) {
      const missing = result.errors.includes("مطلب پیدا نشد.");
      return errorResponse(missing ? 404 : 422, missing ? "مطلب پیدا نشد." : "اطلاعات مطلب معتبر نیست.", result.errors);
    }
    return NextResponse.json({ ok: true, post: result.data });
  });
}

export async function DELETE(request: Request, ctx: Ctx) {
  return adminRoute(request, async () => {
    const { id } = await ctx.params;
    const result = deleteAdminPost(getDb(), id);
    if (!result.ok) return errorResponse(404, "مطلب پیدا نشد.");
    return NextResponse.json({ ok: true, ...result.data });
  });
}
