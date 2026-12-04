import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readJson, queryInt, queryParam } from "@/lib/admin/common";
import { adminRoute, errorResponse } from "@/lib/admin/route";
import { createAdminPost, listAdminPosts } from "@/lib/admin/posts";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return adminRoute(request, async () => {
    const url = new URL(request.url);
    const publishedParam = queryParam(url, "published");
    const result = listAdminPosts(getDb(), {
      q: queryParam(url, "q"),
      published: publishedParam === "true" ? true : publishedParam === "false" ? false : null,
      limit: queryInt(url, "limit", 20, 1, 100),
      offset: queryInt(url, "offset", 0, 0, 100000),
    });
    return NextResponse.json({ ok: true, ...result });
  });
}

export async function POST(request: Request) {
  return adminRoute(request, async () => {
    const body = await readJson(request);
    if (!body) return errorResponse(400, "بدنهٔ درخواست باید یک شیء JSON باشد.");

    const result = createAdminPost(getDb(), body);
    if (!result.ok) return errorResponse(422, "اطلاعات مطلب معتبر نیست.", result.errors);
    return NextResponse.json({ ok: true, post: result.data }, { status: 201 });
  });
}
