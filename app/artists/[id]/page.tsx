import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/server/db";
import ArtistView from "@/components/artists/ArtistView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalog = await getCatalog();
  const artist = catalog.artists.find((a) => a.id === id);
  if (!artist) return {};
  return {
    title: artist.name,
    description: artist.bio,
  };
}

export default async function ArtistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalog = await getCatalog();
  const artist = catalog.artists.find((a) => a.id === id);
  if (!artist) notFound();

  const albums = catalog.albums.filter((a) => a.artistId === artist.id);
  const songs = catalog.songs.filter((s) => s.artistId === artist.id).sort((a, b) => a.albumTitle.localeCompare(b.albumTitle) || a.trackNo - b.trackNo);

  return <ArtistView artist={artist} albums={albums} songs={songs} />;
}
