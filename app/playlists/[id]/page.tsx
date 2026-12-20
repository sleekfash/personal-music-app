import { notFound } from "next/navigation";
import { getPlaylist } from "@/lib/playlists";
import PlaylistDetail from "@/components/playlists/PlaylistDetail";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const playlist = getPlaylist(id);
  if (!playlist) return {};
  return { title: playlist.name };
}

export default async function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const playlist = getPlaylist(id);
  if (!playlist) notFound();
  return <PlaylistDetail playlist={playlist} />;
}
