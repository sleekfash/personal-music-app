import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { STORAGE_DIR } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LOG_PATH = path.join(STORAGE_DIR, "events.log");
const MAX_LOG_BYTES = 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const event = {
      at: new Date().toISOString(),
      type: typeof body.type === "string" ? body.type.slice(0, 40) : "unknown",
      message: typeof body.message === "string" ? body.message.slice(0, 500) : "",
      path: typeof body.path === "string" ? body.path.slice(0, 200) : "",
      source: typeof body.source === "string" ? body.source.slice(0, 200) : "",
      line: typeof body.line === "number" ? body.line : undefined,
      value: typeof body.value === "number" ? Math.round(body.value) : undefined,
    };
    await fs.mkdir(STORAGE_DIR, { recursive: true });
    const stat = await fs.stat(LOG_PATH).catch(() => null);
    if (stat && stat.size > MAX_LOG_BYTES) {
      await fs.rename(LOG_PATH, path.join(STORAGE_DIR, "events.old.log")).catch(() => undefined);
    }
    await fs.appendFile(LOG_PATH, JSON.stringify(event) + "\n", "utf8");
  } catch {
    // Monitoring must never break the app.
  }
  return new NextResponse(null, { status: 204 });
}
