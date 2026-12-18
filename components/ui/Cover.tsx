"use client";

import Image from "next/image";
import { useState } from "react";
import Icon from "@/components/ui/Icon";

export default function Cover({ src, alt, className = "", sizes = "(max-width: 768px) 96px, 160px", priority = false }: { src?: string | null; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-xl bg-white/[0.06] ${className}`}>
      {showImage ? (
        <Image src={src as string} alt={alt} fill sizes={sizes} loading={priority ? "eager" : "lazy"} onError={() => setFailed(true)} className="object-cover" unoptimized={true} />
      ) : (
        <span aria-label={alt} role="img" className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-600/70 via-indigo-600/60 to-sky-500/50 text-white/70">
          <Icon name="music" className="h-1/3 w-1/3" />
        </span>
      )}
    </span>
  );
}
