import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { queryInt, queryParam } from "@/lib/admin/common";
import { adminRoute } from "@/lib/admin/route";
import { listAdminCustomers } from "@/lib/admin/customers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return adminRoute(request, async () => {
    const url = new URL(request.url);
    const result = listAdminCustomers(getDb(), {
      q: queryParam(url, "q"),
      limit: queryInt(url, "limit", 20, 1, 100),
      offset: queryInt(url, "offset", 0, 0, 100000),
    });
    return NextResponse.json({ ok: true, ...result });
  });
}
