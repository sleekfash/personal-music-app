"use client";

import Cover from "@/components/ui/Cover";
import Icon from "@/components/ui/Icon";
import { formatTime } from "@/lib/player";
import { usePlayer } from "@/store/player";

/** Slide-out queue drawer. Reorder, remove, or jump to any song. */
export default function QueuePanel() {
  const open = usePlayer((s) => s.queueOpen);
  const queue = usePlayer((s) => s.queue);
  const currentIndex = usePlayer((s) => s.currentIndex);
  const isPlaying = usePlayer((s) => s.isPlaying);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Play queue">
      <button type="button" aria-label="Close queue" tabIndex={-1} onClick={() => usePlayer.getState().setQueueOpen(false)} className="absolute inset-0 h-full w-full cursor-default bg-black/60 backdrop-blur-sm" />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-sm flex-col border-l border-white/10 bg-zinc-950/95 shadow-2xl shadow-black/60 backdrop-blur-xl md:max-w-96">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-white">Queue</h2>
            <p className="text-xs text-zinc-500">{queue.length === 0 ? "Nothing queued" : `${currentIndex + 1} of ${queue.length}`}</p>
          </div>
          <div className="flex items-center gap-2">
            {queue.length > 0 && (
              <button type="button" onClick={() => usePlayer.getState().clearQueue()} className="rounded-full px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400">
                Clear
              </button>
            )}
            <button type="button" autoFocus onClick={() => usePlayer.getState().setQueueOpen(false)} aria-label="Close queue" className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400">
              <Icon name="close" className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-3">
          {queue.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <Icon name="queue" className="h-10 w-10 text-zinc-600" />
              <p className="mt-3 text-sm font-medium text-zinc-300">The queue is empty</p>
              <p className="mt-1 text-xs text-zinc-500">Pick a song, album, or playlist to start listening.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {queue.map((song, index) => {
                const active = index === currentIndex;
                return (
                  <li key={`${song.id}-${index}`} className={`group flex items-center gap-2 rounded-xl px-2 py-2 transition ${active ? "bg-violet-500/15 ring-1 ring-violet-400/30" : "hover:bg-white/[0.05]"}`}>
                    <button type="button" onClick={() => usePlayer.getState().playAt(index)} aria-label={`Play ${song.title} by ${song.artistName}`} aria-current={active ? "true" : undefined} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-violet-400">
                      <span className="relative block h-10 w-10 shrink-0">
                        <Cover src={song.coverUrl} alt={song.albumTitle} sizes="40px" className="h-10 w-10 rounded-lg" />
                        {active && isPlaying && (
                          <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50">
                            <span className="equalizer flex h-3.5 items-end gap-[2px]">
                              <span />
                              <span />
                              <span />
                            </span>
                          </span>
                        )}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className={`truncate text-sm font-medium ${active ? "text-violet-300" : "text-white"}`}>{song.title}</span>
                        <span className="truncate text-xs text-zinc-400">{song.artistName}</span>
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums text-zinc-500">{formatTime(song.durationSec)}</span>
                    </button>
                    <span className="flex shrink-0 flex-col">
                      <button type="button" aria-label={`Move ${song.title} up`} disabled={index === 0} onClick={() => usePlayer.getState().moveQueueItem(index, -1)} className="flex h-4 w-6 items-center justify-center rounded text-zinc-500 hover:text-white disabled:opacity-20">
                        <Icon name="up" className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" aria-label={`Move ${song.title} down`} disabled={index === queue.length - 1} onClick={() => usePlayer.getState().moveQueueItem(index, 1)} className="flex h-4 w-6 items-center justify-center rounded text-zinc-500 hover:text-white disabled:opacity-20">
                        <Icon name="down" className="h-3.5 w-3.5" />
                      </button>
                    </span>
                    <button type="button" aria-label={`Remove ${song.title} from queue`} onClick={() => usePlayer.getState().removeFromQueue(index)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition hover:bg-white/10 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-violet-400">
                      <Icon name="close" className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
