import type { RawCatalog } from "@/lib/types";

const createdAt = "2026-01-01T00:00:00.000Z";

export const SEED: RawCatalog = {
  artists: [
    { id: "ar-mira-vale", name: "Mira Vale", bio: "Warm ambient songs for slow mornings and quiet rooms." },
    { id: "ar-slow-hours", name: "The Slow Hours", bio: "Lo-fi beats and late-night city walks." },
    { id: "ar-lumen-drift", name: "Lumen Drift", bio: "Electronic waves, sea air, and open night skies." },
  ],
  albums: [
    { id: "al-morning-light", title: "Morning Light", artistId: "ar-mira-vale", coverUrl: "/covers/morning-light.jpg", year: 2025, genre: "Ambient" },
    { id: "al-paper-moons", title: "Paper Moons", artistId: "ar-mira-vale", coverUrl: "/covers/paper-moons.jpg", year: 2026, genre: "Indie" },
    { id: "al-city-walk", title: "City Walk", artistId: "ar-slow-hours", coverUrl: "/covers/city-walk.jpg", year: 2025, genre: "Lo-fi" },
    { id: "al-ocean-breeze", title: "Ocean Breeze", artistId: "ar-lumen-drift", coverUrl: "/covers/ocean-breeze.jpg", year: 2024, genre: "Chill" },
    { id: "al-night-sky", title: "Night Sky", artistId: "ar-lumen-drift", coverUrl: "/covers/night-sky.jpg", year: 2026, genre: "Electronic" },
  ],
  songs: [
    { id: "sg-first-light", title: "First Light", artistId: "ar-mira-vale", albumId: "al-morning-light", audioUrl: "/audio/morning-light.wav", genre: "Ambient", durationSec: 8, trackNo: 1, createdAt },
    { id: "sg-slow-sunrise", title: "Slow Sunrise", artistId: "ar-mira-vale", albumId: "al-morning-light", audioUrl: "/audio/morning-light.wav", genre: "Ambient", durationSec: 8, trackNo: 2, createdAt },
    { id: "sg-warm-window", title: "Warm Window", artistId: "ar-mira-vale", albumId: "al-morning-light", audioUrl: "/audio/morning-light.wav", genre: "Ambient", durationSec: 8, trackNo: 3, createdAt },
    { id: "sg-paper-moons", title: "Paper Moons", artistId: "ar-mira-vale", albumId: "al-paper-moons", audioUrl: "/audio/night-sky.wav", genre: "Indie", durationSec: 8, trackNo: 1, createdAt },
    { id: "sg-quiet-room", title: "Quiet Room", artistId: "ar-mira-vale", albumId: "al-paper-moons", audioUrl: "/audio/morning-light.wav", genre: "Indie", durationSec: 8, trackNo: 2, createdAt },
    { id: "sg-city-walk", title: "City Walk", artistId: "ar-slow-hours", albumId: "al-city-walk", audioUrl: "/audio/city-walk.wav", genre: "Lo-fi", durationSec: 8, trackNo: 1, createdAt },
    { id: "sg-crosswalk", title: "Crosswalk", artistId: "ar-slow-hours", albumId: "al-city-walk", audioUrl: "/audio/city-walk.wav", genre: "Lo-fi", durationSec: 8, trackNo: 2, createdAt },
    { id: "sg-late-tram", title: "Late Tram", artistId: "ar-slow-hours", albumId: "al-city-walk", audioUrl: "/audio/city-walk.wav", genre: "Lo-fi", durationSec: 8, trackNo: 3, createdAt },
    { id: "sg-ocean-breeze", title: "Ocean Breeze", artistId: "ar-lumen-drift", albumId: "al-ocean-breeze", audioUrl: "/audio/ocean-breeze.wav", genre: "Chill", durationSec: 8, trackNo: 1, createdAt },
    { id: "sg-salt-air", title: "Salt Air", artistId: "ar-lumen-drift", albumId: "al-ocean-breeze", audioUrl: "/audio/ocean-breeze.wav", genre: "Chill", durationSec: 8, trackNo: 2, createdAt },
    { id: "sg-night-sky", title: "Night Sky", artistId: "ar-lumen-drift", albumId: "al-night-sky", audioUrl: "/audio/night-sky.wav", genre: "Electronic", durationSec: 8, trackNo: 1, createdAt },
    { id: "sg-afterglow", title: "Afterglow", artistId: "ar-lumen-drift", albumId: "al-night-sky", audioUrl: "/audio/night-sky.wav", genre: "Electronic", durationSec: 8, trackNo: 2, createdAt },
    { id: "sg-tidal", title: "Tidal", artistId: "ar-lumen-drift", albumId: "al-night-sky", audioUrl: "/audio/ocean-breeze.wav", genre: "Electronic", durationSec: 8, trackNo: 3, createdAt },
  ],
};
