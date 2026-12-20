"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { getDominantColor, withAlpha } from "@/lib/color";

type AccentScopeProps = {
  coverUrl: string;
  fallback?: string;
  className?: string;
  children: ReactNode;
};

/** Sets --accent CSS variables from the cover image for everything inside. */
export default function AccentScope({ coverUrl, fallback = "#7c3aed", className = "", children }: AccentScopeProps) {
  const [color, setColor] = useState(fallback);

  useEffect(() => {
    let alive = true;
    getDominantColor(coverUrl, fallback).then((next) => {
      if (alive) setColor(next);
    });
    return () => {
      alive = false;
    };
  }, [coverUrl, fallback]);

  const style = {
    "--accent": color,
    "--accent-soft": withAlpha(color, 0.22),
    "--accent-glow": withAlpha(color, 0.5),
    "--accent-line": withAlpha(color, 0.45),
  } as CSSProperties;

  return (
    <div style={style} className={className} data-accent={color}>
      {children}
    </div>
  );
}
