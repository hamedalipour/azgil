import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readJson } from "@/lib/admin/common";
import { adminRoute, errorResponse } from "@/lib/admin/route";
import { createAdminCategory, listAdminCategories } from "@/lib/admin/categories";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return adminRoute(request, async () => {
    const items = listAdminCategories(getDb());
    return NextResponse.json({ ok: true, items, total: items.length });
  });
}

export async function POST(request: Request) {
  return adminRoute(request, async () => {
    const body = await readJson(request);
    if (!body) return errorResponse(400, "بدنهٔ درخواست باید یک شیء JSON باشد.");

    const result = createAdminCategory(getDb(), body);
    if (!result.ok) return errorResponse(422, "اطلاعات دسته معتبر نیست.", result.errors);
    return NextResponse.json({ ok: true, category: result.data }, { status: 201 });
  });
}
