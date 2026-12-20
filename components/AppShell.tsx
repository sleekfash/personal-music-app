"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Icon, { ICONS } from "@/components/ui/Icon";
import InstallButton from "@/components/InstallButton";
import { usePlayer } from "@/store/player";
import { usePlaylists } from "@/store/playlists";

const NAV: Array<{ href: string; label: string; icon: keyof typeof ICONS }> = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/search", label: "Search", icon: "search" },
  { href: "/library", label: "Library", icon: "library" },
  { href: "/upload", label: "Upload", icon: "upload" },
];

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-violet-400">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg shadow-violet-500/30">
        <Icon name="music" className="h-[18px] w-[18px]" />
      </span>
      <span className="text-lg font-bold tracking-tight text-white">My Music</span>
    </Link>
  );
}

function GlobalSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  return (
    <form role="search" onSubmit={(e) => {
      e.preventDefault();
      const q = value.trim();
      if (q) { router.push(`/search?q=${encodeURIComponent(q)}`); setValue(""); }
      else router.push("/search");
    }} className="relative min-w-0 flex-1">
      <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
      <input type="search" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Search songs, artists, albums" aria-label="Search songs, artists, and albums" className="h-10 w-full rounded-full border border-white/10 bg-white/[0.05] pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 outline-none transition focus:border-violet-400/50 focus:bg-white/[0.08]" />
    </form>
  );
}

function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const playlists = usePlaylists((s) => s.playlists);
  const hasHydrated = usePlaylists((s) => s.hasHydrated);
  const createPlaylist = usePlaylists((s) => s.createPlaylist);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  function submitNew(e: React.FormEvent) {
    e.preventDefault();
    const id = createPlaylist(name || "New playlist");
    setName("");
    setCreating(false);
    router.push(`/playlists/${id}`);
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/[0.06] bg-zinc-950/50 px-4 py-6 backdrop-blur-xl md:flex">
      <div className="px-2"><Brand /></div>
      <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-violet-400 ${active ? "bg-white/[0.08] text-white" : "text-zinc-400 hover:bg-white/[0.04] hover:text-white"}`}>
              <Icon name={item.icon} className={`h-5 w-5 ${active ? "text-violet-300" : ""}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-8 flex min-h-0 flex-1 flex-col border-t border-white/[0.06] pt-5">
        <div className="flex items-center justify-between px-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Playlists</p>
          <button type="button" aria-label="New playlist" title="New playlist" onClick={() => setCreating((v) => !v)} className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400">
            <Icon name={creating ? "close" : "plus"} className="h-4 w-4" />
          </button>
        </div>
        {creating && (
          <form onSubmit={submitNew} className="mt-2 px-1">
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setCreating(false); setName(""); } }} maxLength={80} placeholder="Playlist name" aria-label="New playlist name" className="h-9 w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-violet-400/50" />
          </form>
        )}
        <div className="mt-2 min-h-0 flex-1 overflow-y-auto pb-4">
          {hasHydrated && playlists.length === 0 ? (
            <p className="px-3 py-2 text-xs leading-relaxed text-zinc-500">No playlists yet. Use the + button to make your first one.</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {(hasHydrated ? playlists : []).map((playlist) => {
                const active = pathname === `/playlists/${playlist.id}`;
                return (
                  <li key={playlist.id}>
                    <Link href={`/playlists/${playlist.id}`} aria-current={active ? "page" : undefined} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-violet-400 ${active ? "bg-white/[0.08] text-white" : "text-zinc-400 hover:bg-white/[0.04] hover:text-white"}`}>
                      <Icon name="folder" className="h-4 w-4 shrink-0 text-zinc-500" />
                      <span className="truncate">{playlist.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      <div className="mt-3 shrink-0 border-t border-white/[0.06] pt-4"><InstallButton /></div>
    </aside>
  );
}

function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-4 border-t border-white/10 bg-zinc-950/95 backdrop-blur-xl md:hidden">
      {NAV.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition ${active ? "text-violet-300" : "text-zinc-500 hover:text-zinc-200"}`}>
            <Icon name={item.icon} className="h-5 w-5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** App frame: sidebar, top bar, mobile tabs, and the persistent content area. */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void usePlayer.persist.rehydrate();
    void usePlaylists.persist.rehydrate();
    setReady(true);
  }, []);

  return (
    <div className={ready ? "" : "opacity-100"}>
      <Sidebar />
      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/[0.06] bg-[#09090d]/80 px-4 py-3 backdrop-blur-xl sm:px-6 md:px-8">
          <div className="md:hidden"><Brand /></div>
          <div className="hidden min-w-0 flex-1 md:block">
            <div className="max-w-xl"><GlobalSearch /></div>
          </div>
          <div className="flex-1 md:hidden" />
          <Link href="/upload" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 text-sm font-medium text-white transition hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-violet-400">
            <Icon name="upload" className="h-4 w-4" />
            <span className="hidden sm:inline">Upload</span>
          </Link>
        </header>
        <main id="main-content" key={pathname} className="mx-auto w-full max-w-6xl px-4 pb-72 pt-6 sm:px-6 md:px-8 md:pb-40">{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
