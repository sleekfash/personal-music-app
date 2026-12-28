"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { invalidateCatalog } from "@/lib/useCatalog";

const AUDIO_ACCEPT = ".wav,.mp3,.ogg,.m4a,.aac,.webm,.flac,audio/*";
const COVER_ACCEPT = ".jpg,.jpeg,.png,.webp,.avif,image/*";

export default function UploadForm() {
  const router = useRouter();
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreview, setAudioPreview] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [genre, setGenre] = useState("");
  const [durationSec, setDurationSec] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setAudioFile(null);
    setAudioPreview("");
    setCoverFile(null);
    setCoverPreview("");
    setTitle("");
    setArtist("");
    setAlbum("");
    setGenre("");
    setDurationSec(0);
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Enter a song title.");
      return;
    }
    if (!artist.trim()) {
      setError("Enter an artist name.");
      return;
    }
    if (!album.trim()) {
      setError("Enter an album name.");
      return;
    }
    if (!audioFile) {
      setError("Choose an audio file.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("title", title.trim());
      form.set("artist", artist.trim());
      form.set("album", album.trim());
      form.set("genre", genre.trim());
      form.set("durationSec", String(Math.round(durationSec) || 0));
      form.set("audio", audioFile);
      if (coverFile) form.set("cover", coverFile);

      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await res.json().catch(() => null)) as { error?: string; song?: { id: string; albumId: string } } | null;
      if (!res.ok || !data?.song) {
        throw new Error(data?.error || "Upload failed.");
      }
      invalidateCatalog();
      router.push(`/albums/${data.song.albumId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fade-up">
      <form onSubmit={submit} className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-3xl font-bold tracking-tight text-white">Add a song</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Choose an audio file from this device, add its details, and add an optional cover image. The file is stored on the server.
        </p>

        <div className="mt-6 flex flex-col gap-4">
          <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.03] p-6 text-center">
            <input
              accept={AUDIO_ACCEPT}
              type="file"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setAudioFile(file);
                if (audioPreview) URL.revokeObjectURL(audioPreview);
                setDurationSec(0);
                if (!file) {
                  setAudioPreview("");
                  return;
                }
                const url = URL.createObjectURL(file);
                setAudioPreview(url);
                if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, ""));
                const probe = new Audio();
                probe.preload = "metadata";
                probe.onloadedmetadata = () => {
                  if (Number.isFinite(probe.duration)) setDurationSec(probe.duration);
                };
                probe.src = url;
              }}
              className="hidden"
              id="audio-file"
            />
            <button
              type="button"
              onClick={() => document.getElementById("audio-file")?.click()}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.10]"
            >
              <Icon name="upload" className="h-4 w-4" />
              <span>Choose audio file</span>
            </button>
            <p className="mt-2 text-xs text-zinc-500">
              {audioFile ? `${audioFile.name} · ${(audioFile.size / (1024 * 1024)).toFixed(2)} MB` : "WAV, MP3, OGG, M4A, AAC, WebM, or FLAC. Max 30 MB."}
            </p>
            {audioPreview && <audio controls src={audioPreview} className="mx-auto mt-3 w-full max-w-md" />}
          </div>

          <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <span className="text-sm font-medium text-white">Song title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Track title"
              maxLength={120}
              className="max-w-[26rem] rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-violet-400/50"
            />
          </label>

          <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <span className="text-sm font-medium text-white">Artist</span>
            <input
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Artist name"
              maxLength={120}
              className="max-w-[26rem] rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-violet-400/50"
            />
          </label>

          <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <span className="text-sm font-medium text-white">Album</span>
            <input
              value={album}
              onChange={(e) => setAlbum(e.target.value)}
              placeholder="Album name"
              maxLength={120}
              className="max-w-[26rem] rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-violet-400/50"
            />
          </label>

          <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <span className="text-sm font-medium text-white">Genre</span>
            <input
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="Other"
              maxLength={40}
              className="max-w-[26rem] rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-violet-400/50"
            />
          </label>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <span className="text-sm font-medium text-white">Cover image (optional)</span>
            <div className="flex items-center gap-3">
              {coverPreview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverPreview} alt="Cover preview" className="h-10 w-10 rounded-lg object-cover" />
              )}
              <input
                accept={COVER_ACCEPT}
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setCoverFile(file);
                  if (coverPreview) URL.revokeObjectURL(coverPreview);
                  setCoverPreview(file ? URL.createObjectURL(file) : "");
                }}
                className="hidden"
                id="cover-file"
              />
              <button
                type="button"
                onClick={() => document.getElementById("cover-file")?.click()}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.10]"
              >
                <Icon name="upload" className="h-4 w-4" />
                <span>Choose cover</span>
              </button>
            </div>
          </div>

          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-full px-4 py-2 text-sm font-medium text-zinc-400 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !audioFile || !title.trim() || !artist.trim() || !album.trim()}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-zinc-950 shadow-lg shadow-violet-500/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? (
                <span className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-zinc-950 border-t-transparent" />
              ) : (
                <Icon name="upload" className="h-4 w-4" />
              )}
              <span>Upload</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
