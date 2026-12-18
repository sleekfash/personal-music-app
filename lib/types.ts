export type RepeatMode = "off" | "all" | "one";

export type Artist = {
  id: string;
  name: string;
  bio: string;
};

export type Album = {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  coverUrl: string;
  year: number;
  genre: string;
};

export type Song = {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  albumId: string;
  albumTitle: string;
  coverUrl: string;
  audioUrl: string;
  genre: string;
  durationSec: number;
  trackNo: number;
  createdAt: string;
};

export type Catalog = {
  artists: Artist[];
  albums: Album[];
  songs: Song[];
};

export type RawAlbum = {
  id: string;
  title: string;
  artistId: string;
  coverUrl: string;
  year: number;
  genre: string;
};

export type RawSong = {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  audioUrl: string;
  genre: string;
  durationSec: number;
  trackNo: number;
  createdAt: string;
};

export type RawCatalog = {
  artists: Artist[];
  albums: RawAlbum[];
  songs: RawSong[];
};

export type ArtistResult = Artist & {
  songCount: number;
  coverUrl: string;
};

export type AlbumResult = Album & {
  songCount: number;
};

export type SearchResponse = {
  query: string;
  songs: Song[];
  artists: ArtistResult[];
  albums: AlbumResult[];
  genres: string[];
};

export type Playlist = {
  id: string;
  name: string;
  description: string;
  songIds: string[];
  createdAt: string;
  updatedAt: string;
};
