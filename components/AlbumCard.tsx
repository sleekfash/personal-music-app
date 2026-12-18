import Link from "next/link";
import Cover from "@/components/ui/Cover";
import type { Album } from "@/lib/types";

export default function AlbumCard({ album, subtitle }: { album: Album; subtitle?: string }) {
  return (
    <Link
      href={`/albums/${album.id}`}
      className="group block rounded-2xl p-2 transition hover:bg-white/[0.05] focus-visible:bg-white/[0.05]"
    >
      <Cover
        src={album.coverUrl}
        alt={`${album.title} cover`}
        sizes="(max-width: 768px) 40vw, 200px"
        className="aspect-square w-full rounded-xl shadow-lg shadow-black/40 transition duration-300 group-hover:scale-[1.02] group-hover:shadow-xl"
      />
      <p className="mt-3 truncate text-sm font-semibold text-white">{album.title}</p>
      <p className="truncate text-xs text-zinc-400">{subtitle ?? album.artistName}</p>
    </Link>
  );
}
