import type { AlbumResult, ArtistResult, Catalog, SearchResponse, Song } from "@/lib/types";

function norm(text: string) {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

/** Score how well one text field matches the query. Higher is better. 0 means no match. */
export function matchScore(text: string, query: string): number {
  if (!query) return 0;
  const t = norm(text);
  const q = norm(query);
  if (!t || !q) return 0;
  if (t === q) return 3;
  if (t.startsWith(q)) return 2.2;
  if (t.split(/[^a-z0-9]+/).some((word) => word.startsWith(q))) return 1.6;
  if (t.includes(q)) return 1;
  return 0;
}

function songScore(song: Song, query: string): number {
  return (
    matchScore(song.title, query) * 100 +
    matchScore(song.artistName, query) * 55 +
    matchScore(song.albumTitle, query) * 45 +
    matchScore(song.genre, query) * 20
  );
}

export function searchCatalog(catalog: Catalog, rawQuery: string, genre?: string): SearchResponse {
  const query = rawQuery.trim().slice(0, 100);
  const genreFilter = genre?.trim() && genre !== "all" ? genre.trim().toLowerCase() : "";
  const genres = Array.from(new Set(catalog.songs.map((s) => s.genre))).sort();

  const genreSongs = catalog.songs.filter(
    (song) => !genreFilter || song.genre.toLowerCase() === genreFilter
  );

  let songs: Song[];
  if (!query) {
    songs = [...genreSongs].sort((a, b) => {
      const byAlbum = a.albumTitle.localeCompare(b.albumTitle);
      return byAlbum !== 0 ? byAlbum : a.trackNo - b.trackNo;
    });
  } else {
    songs = genreSongs
      .map((song) => ({ song, score: songScore(song, query) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.song.title.localeCompare(b.song.title))
      .map((item) => item.song);
  }

  const songById = new Map(catalog.songs.map((s) => [s.id, s]));
  const bestSongByAlbum = new Map<string, number>();
  const bestSongByArtist = new Map<string, number>();
  for (const song of songs) {
    bestSongByAlbum.set(song.albumId, Math.max(bestSongByAlbum.get(song.albumId) ?? 0, songScore(song, query)));
    bestSongByArtist.set(song.artistId, Math.max(bestSongByArtist.get(song.artistId) ?? 0, songScore(song, query)));
  }

  const albums: AlbumResult[] = catalog.albums
    .map((album) => {
      const albumSongs = catalog.songs.filter((s) => s.albumId === album.id);
      const firstCover = album.coverUrl || albumSongs.find((s) => s.coverUrl)?.coverUrl || "";
      const score = query
        ? matchScore(album.title, query) * 100 +
          matchScore(album.artistName, query) * 55 +
          matchScore(album.genre, query) * 20 +
          (bestSongByAlbum.get(album.id) ?? 0) * 0.25
        : !genreFilter || album.genre.toLowerCase() === genreFilter || albumSongs.some((s) => s.genre.toLowerCase() === genreFilter)
          ? 1
          : 0;
      return { ...album, coverUrl: firstCover, songCount: albumSongs.length, score };
    })
    .filter((album) => album.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .map(({ score: _score, ...album }) => album);

  const artists: ArtistResult[] = catalog.artists
    .map((artist) => {
      const artistSongs = catalog.songs.filter((s) => s.artistId === artist.id);
      const artistAlbums = catalog.albums.filter((a) => a.artistId === artist.id);
      const coverUrl =
        artistAlbums.find((a) => a.coverUrl)?.coverUrl ||
        artistSongs.find((s) => s.coverUrl)?.coverUrl ||
        "";
      const score = query
        ? matchScore(artist.name, query) * 100 + (bestSongByArtist.get(artist.id) ?? 0) * 0.3
        : artistSongs.some((s) => !genreFilter || s.genre.toLowerCase() === genreFilter)
          ? 1
          : 0;
      return { ...artist, coverUrl, songCount: artistSongs.length, score };
    })
    .filter((artist) => artist.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .map(({ score: _score, ...artist }) => artist);

  void songById;
  return { query, songs, artists, albums, genres };
}
