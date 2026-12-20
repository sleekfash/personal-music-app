import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/server/db";
import AlbumView from "@/components/albums/AlbumView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalog = await getCatalog();
  const album = catalog.albums.find((a) => a.id === id);
  if (!album) return {};
  return {
    title: album.title,
    description: `${album.title} by ${album.artistName}`,
  };
}

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalog = await getCatalog();
  const album = catalog.albums.find((a) => a.id === id);
  if (!album) notFound();

  const artist = catalog.artists.find((a) => a.id === album.artistId)!;
  const songs = catalog.songs.filter((s) => s.albumId === album.id).sort((a, b) => a.trackNo - b.trackNo);

  return <AlbumView album={album} artist={artist} songs={songs} />;
}
