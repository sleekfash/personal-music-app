import { NextRequest, NextResponse } from "next/server";
import { getCatalog } from "@/lib/server/db";
import { searchCatalog } from "@/lib/server/search";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? "";
  const genre = request.nextUrl.searchParams.get("genre") ?? undefined;
  try {
    const catalog = await getCatalog();
    const result = searchCatalog(catalog, query, genre);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Search failed. Try again." }, { status: 500 });
  }
}
