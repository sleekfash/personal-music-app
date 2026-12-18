import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { STORAGE_DIR, addSong } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 30 * 1024 * 1024;
const MAX_COVER_BYTES = 6 * 1024 * 1024;

const AUDIO_TYPES: Record<string, string> = {
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/vnd.wave": "wav",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/webm": "webm",
  "audio/flac": "flac",
  "audio/x-flac": "flac",
};

const AUDIO_EXTS: Record<string, string> = {
  wav: "wav",
  mp3: "mp3",
  ogg: "ogg",
  m4a: "m4a",
  aac: "aac",
  webm: "webm",
  flac: "flac",
};

const COVER_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const COVER_EXTS: Record<string, string> = {
  jpg: "jpg",
  jpeg: "jpg",
  png: "png",
  webp: "webp",
  avif: "avif",
};

function extOf(name: string) {
  return (name.split(".").pop() ?? "").toLowerCase();
}

function cleanText(value: FormDataEntryValue | null, max: number) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("The upload form could not be read.");
  }

  const title = cleanText(form.get("title"), 120);
  const artistName = cleanText(form.get("artist"), 120);
  const albumTitle = cleanText(form.get("album"), 120);
  const genre = cleanText(form.get("genre"), 40) || "Other";
  const durationRaw = Number(form.get("durationSec"));
  const durationSec = Number.isFinite(durationRaw) ? Math.min(Math.max(durationRaw, 0), 36000) : 0;

  const audio = form.get("audio");
  const cover = form.get("cover");

  if (!title) return fail("Add a song title.");
  if (!artistName) return fail("Add an artist name.");
  if (!albumTitle) return fail("Add an album name.");
  if (!(audio instanceof File) || audio.size === 0) return fail("Choose an audio file.");

  const audioExt =
    AUDIO_TYPES[audio.type.toLowerCase()] ?? (audio.type ? "" : AUDIO_EXTS[extOf(audio.name)]) ?? AUDIO_EXTS[extOf(audio.name)];
  if (!audioExt) {
    return fail("That audio type is not supported. Use WAV, MP3, OGG, M4A, AAC, WebM, or FLAC.");
  }
  if (audio.size > MAX_AUDIO_BYTES) return fail("The audio file is too large. The limit is 30 MB.");

  let coverExt = "";
  let coverFile: File | null = null;
  if (cover instanceof File && cover.size > 0) {
    coverExt = COVER_TYPES[cover.type.toLowerCase()] ?? COVER_EXTS[extOf(cover.name)] ?? "";
    if (!coverExt) return fail("Cover art must be a JPG, PNG, WebP, or AVIF image.");
    if (cover.size > MAX_COVER_BYTES) return fail("The cover image is too large. The limit is 6 MB.");
    coverFile = cover;
  }

  const audioDir = path.join(STORAGE_DIR, "audio");
  const coverDir = path.join(STORAGE_DIR, "covers");
  const audioName = `${randomUUID()}.${audioExt}`;
  const coverName = coverFile ? `${randomUUID()}.${coverExt}` : "";
  const audioPath = path.join(audioDir, audioName);
  const coverPath = coverName ? path.join(coverDir, coverName) : "";

  try {
    await fs.mkdir(audioDir, { recursive: true });
    await fs.writeFile(audioPath, Buffer.from(await audio.arrayBuffer()));
    if (coverFile && coverPath) {
      await fs.mkdir(coverDir, { recursive: true });
      await fs.writeFile(coverPath, Buffer.from(await coverFile.arrayBuffer()));
    }

    const song = await addSong({
      title,
      artistName,
      albumTitle,
      genre,
      durationSec,
      audioUrl: `/api/files/audio/${audioName}`,
      coverUrl: coverName ? `/api/files/covers/${coverName}` : "",
    });
    return NextResponse.json({ song }, { status: 201 });
  } catch (error) {
    await fs.rm(audioPath, { force: true }).catch(() => undefined);
    if (coverPath) await fs.rm(coverPath, { force: true }).catch(() => undefined);
    console.error("Upload failed", error);
    return fail("The song could not be saved. Try again.", 500);
  }
}
