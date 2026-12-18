"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";

export default function SearchChips({ chips, label, onChange }: { chips: { label: string; value: string; active?: boolean }[]; label?: string; onChange?: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">
        {label ?? "Filters"}
        <button type="button" aria-label="Toggle filters" onClick={() => setOpen((v) => !v)} className="ml-auto h-6 w-6 flex items-center justify-center rounded-full text-zinc-500 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400">
          <Icon name={open ? "close" : "plus"} className="h-[14px] w-[14px]" />
        </button>
      </p>
      {open && (
        <div className="mb-3 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <button key={chip.value} type="button" onClick={() => onChange?.(chip.value)} className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-violet-400 ${chip.active ? "bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/30" : "border border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/[0.1] hover:text-white"}`}>
              {chip.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
