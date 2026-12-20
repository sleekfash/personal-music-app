import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { STORAGE_DIR } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTENT_TYPES: Record<string, string> = {
  wav: "audio/wav",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  webm: "audio/webm",
  flac: "audio/flac",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

const FOLDERS = new Set(["audio", "covers"]);
const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

async function resolveFile(segments: string[]) {
  if (segments.length !== 2) return null;
  const [folder, name] = segments;
  if (!FOLDERS.has(folder) || !NAME_RE.test(name) || name.includes("..")) return null;
  const type = CONTENT_TYPES[name.split(".").pop()?.toLowerCase() ?? ""];
  if (!type) return null;
  const filePath = path.join(STORAGE_DIR, folder, name);
  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) return null;
    return { filePath, type, size: stat.size };
  } catch {
    return null;
  }
}

function notFound() {
  return NextResponse.json({ error: "File not found." }, { status: 404 });
}

function buildHeaders(type: string, size: number, length: number, range?: { start: number; end: number }) {
  const headers = new Headers({
    "Content-Type": type,
    "Content-Length": String(length),
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });
  if (range) headers.set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
  return headers;
}

function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return "invalid";
  const [, startText, endText] = match;
  if (!startText && !endText) return "invalid";
  let start: number;
  let end: number;
  if (!startText) {
    const suffix = Number(endText);
    if (!Number.isFinite(suffix) || suffix <= 0) return "invalid";
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(startText);
    end = endText ? Number(endText) : size - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return "invalid";
  return { start, end: Math.min(end, size - 1) };
}

async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }, headOnly: boolean) {
  const { path: segments } = await context.params;
  const file = await resolveFile(segments);
  if (!file) return notFound();

  const rangeHeader = request.headers.get("range");
  const range = parseRange(rangeHeader, file.size);

  if (range === "invalid") {
    return new NextResponse(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${file.size}`, "Accept-Ranges": "bytes" },
    });
  }

  try {
    if (headOnly) {
      return new NextResponse(null, {
        status: range ? 206 : 200,
        headers: buildHeaders(file.type, file.size, range ? range.end - range.start + 1 : file.size, range ?? undefined),
      });
    }
    const buffer = await fs.readFile(file.filePath);
    if (range) {
      const slice = buffer.subarray(range.start, range.end + 1);
      return new NextResponse(new Uint8Array(slice), {
        status: 206,
        headers: buildHeaders(file.type, file.size, slice.length, range),
      });
    }
    return new NextResponse(new Uint8Array(buffer), { status: 200, headers: buildHeaders(file.type, file.size, file.size) });
  } catch {
    return notFound();
  }
}

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handle(request, context, false);
}

export async function HEAD(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handle(request, context, true);
}
