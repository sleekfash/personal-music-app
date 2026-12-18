export type Song = {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  color: string;
  src: string;
};

export const songs: Song[] = [
  {
    id: "1",
    title: "Morning Light",
    artist: "Placeholder Artist",
    album: "Demo Tracks",
    duration: "0:08",
    color: "#e8a87c",
    src: "/audio/morning-light.wav",
  },
  {
    id: "2",
    title: "City Walk",
    artist: "Placeholder Artist",
    album: "Demo Tracks",
    duration: "0:08",
    color: "#85cdca",
    src: "/audio/city-walk.wav",
  },
  {
    id: "3",
    title: "Ocean Breeze",
    artist: "Placeholder Artist",
    album: "Demo Tracks",
    duration: "0:08",
    color: "#7fa8d9",
    src: "/audio/ocean-breeze.wav",
  },
  {
    id: "4",
    title: "Night Sky",
    artist: "Placeholder Artist",
    album: "Demo Tracks",
    duration: "0:08",
    color: "#9a8cba",
    src: "/audio/night-sky.wav",
  },
];
