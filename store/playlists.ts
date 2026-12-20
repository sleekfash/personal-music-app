"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { newPlaylistId } from "@/lib/playlists";
import type { Playlist } from "@/lib/types";

type PlaylistState = {
  playlists: Playlist[];
  hasHydrated: boolean;
  createPlaylist: (name: string, songIds?: string[], description?: string) => string;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addSongsToPlaylist: (id: string, songIds: string[]) => void;
  removeSongFromPlaylist: (id: string, songId: string) => void;
  setHydrated: (value: boolean) => void;
};

export const usePlaylists = create<PlaylistState>()(
  persist(
    (set, get) => ({
      playlists: [],
      hasHydrated: false,

      createPlaylist: (name, songIds = [], description = "") => {
        const id = newPlaylistId();
        const now = new Date().toISOString();
        const playlist: Playlist = {
          id,
          name: name.trim() || "New playlist",
          description: description.trim(),
          songIds: Array.from(new Set(songIds)),
          createdAt: now,
          updatedAt: now,
        };
        set({ playlists: [...get().playlists, playlist] });
        return id;
      },

      renamePlaylist: (id, name) => {
        const clean = name.trim();
        if (!clean) return;
        set({
          playlists: get().playlists.map((p) =>
            p.id === id ? { ...p, name: clean.slice(0, 80), updatedAt: new Date().toISOString() } : p
          ),
        });
      },

      deletePlaylist: (id) => set({ playlists: get().playlists.filter((p) => p.id !== id) }),

      addSongsToPlaylist: (id, songIds) => {
        set({
          playlists: get().playlists.map((p) => {
            if (p.id !== id) return p;
            const next = [...p.songIds];
            for (const songId of songIds) if (!next.includes(songId)) next.push(songId);
            return { ...p, songIds: next, updatedAt: new Date().toISOString() };
          }),
        });
      },

      removeSongFromPlaylist: (id, songId) => {
        set({
          playlists: get().playlists.map((p) =>
            p.id === id
              ? { ...p, songIds: p.songIds.filter((s) => s !== songId), updatedAt: new Date().toISOString() }
              : p
          ),
        });
      },

      movePlaylistSong: (id: string, index: number, dir: -1 | 1) => {
        set({
          playlists: get().playlists.map((p) => {
            if (p.id !== id) return p;
            const target = index + dir;
            if (index < 0 || target < 0 || index >= p.songIds.length || target >= p.songIds.length) return p;
            const songIds = [...p.songIds];
            [songIds[index], songIds[target]] = [songIds[target], songIds[index]];
            return { ...p, songIds, updatedAt: new Date().toISOString() };
          }),
        });
      },

      setHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: "music:playlists",
      skipHydration: true,
      partialize: (state) => ({ playlists: state.playlists }),
      onRehydrateStorage: () => () => {
        usePlaylists.setState({ hasHydrated: true });
      },
    }
  )
);
