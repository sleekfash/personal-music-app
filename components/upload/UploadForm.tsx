"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCatalog } from "@/lib/useCatalog";
import Icon from "@/components/ui/Icon";
import Cover from "@/components/ui/Cover";
import type { Song } from "@/lib/types";

export default function UploadForm() {
  const catalog = useCatalog();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState("");
  const [preview, setPreview] = useState<Song | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!catalog) {
    return <div className="flex h-32 w-full items-center justify-center text-sm text-zinc-400">Loading…</div>;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) {
      setError("Enter a song title.");
      return;
    }
    if (!preview) {
      setError("Paste a direct link to an MP3 or M4A file, or choose a file from this device.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: input.trim(), audioUrl: preview.audioUrl, coverUrl: preview.coverUrl }),
      });
      if (!res.ok) throw new Error("Upload failed.");
      const data = (await res.json()) as { id: string; audioUrl: string; coverUrl?: string };
      router.push(`/albums/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fade-up">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 bg-[#09090d]/90 backdrop-blur-md px-4 py-2">
        <a href="/" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-zinc-500"><path d="M19 14l-7 7-7-7" /></svg>
        </a>
        <span className="text-sm font-semibold text-white">Upload</span>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-3xl font-bold tracking-tight text-white">Add a song</h1>
        <p className="mt-2 text-sm text-zinc-400">Add a new track to your library. Paste a direct audio link or choose a file from this device, and add an optional cover image.</p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <span className="text-sm font-medium text-white">Audio URL (MP3 or M4A)</span>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="https://example.com/track.mp3"
              className="max-w-[26rem] rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-violet-400/50"
            />
          </label>

          {preview ? (
            <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-zinc-500">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-10 w-10"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{preview.title}</p>
                <p className="text-xs text-zinc-500">Direct link — cover will be fetched and added to your library</p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.03] p-6 text-center">
              <input
                accept=".mp3,.m4a,.wav,.ogg,.webm"
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const url = URL.createObjectURL(file);
                    setPreview({ id: "", title: file.name, artistName: "", albumTitle: "", audioUrl: url, coverUrl: "", durationSec: 0, trackNo: 0, genre: "", createdAt: new Date().toISOString(), artistId: "", albumId: "" });
                    setInput(file.name);
                  }
                }}
                className="hidden"
                id="audio-file"
              />
              <button type="button" onClick={() => document.getElementById("audio-file")?.click()} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.10]">
                <Icon name="upload" className="h-4 w-4" />
                <span className="hidden sm:inline">Choose file</span>
              </button>
              <p className="mt-2 text-xs text-zinc-500">Large files upload to your device storage before adding to the library.</p>
            </div>
          )}

          <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <span className="text-sm font-medium text-white">Cover image (optional)</span>
            <input
              accept=".jpg,.jpeg,.png,.webp"
              type="file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setCoverFile(file);
                  const url = URL.createObjectURL(file);
                  setPreview((prev) => (prev ? { ...prev, coverUrl: url } : null));
                }
              }}
              className="hidden"
              id="cover-file"
            />
            <button type="button" onClick={() => document.getElementById("cover-file")?.click()} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.10]">
              <Icon name="upload" className="h-4 w-4" />
              <span className="hidden sm:inline">Choose cover</span>
            </button>
          </label>

          {error && <p className="text-sm text-rose-300">{error}</p>}

          <div className="flex items-center gap-3 justify-end">
            <button type="button" onClick={() => { setPreview(null); setCoverFile(null); setInput(""); setError(null); }} className="rounded-full px-4 py-2 text-sm font-medium text-zinc-400 hover:bg-white/10">Cancel</button>
            <button type="submit" disabled={loading || !preview || !input.trim()} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-zinc-950 shadow-lg shadow-violet-500/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
              {loading ? (
                <span className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-zinc-950 border-t-transparent" />
              ) : (
                <Icon name="upload" className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Upload</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
