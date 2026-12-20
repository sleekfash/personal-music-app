import { NextRequest, NextResponse } from "next/server";
import { getCatalog } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await getCatalog();
  return NextResponse.json(catalog, { headers: { "Cache-Control": "no-store" } });
}
