"use client";

import { useEffect, useState } from "react";
import type { Catalog } from "@/lib/types";

let cache: Catalog | null = null;
let pending: Promise<Catalog> | null = null;

function loadCatalog(): Promise<Catalog> {
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = fetch("/api/catalog")
      .then((res) => {
        if (!res.ok) throw new Error("Could not load the catalog.");
        return res.json() as Promise<Catalog>;
      })
      .then((data) => {
        cache = data;
        return data;
      })
      .catch((error) => {
        pending = null;
        throw error;
      });
  }
  return pending;
}

/** Load the full catalog on the client. Results are cached for the session. */
export function useCatalog(): Catalog | null {
  const [catalog, setCatalog] = useState<Catalog | null>(cache);
  useEffect(() => {
    if (cache) {
      if (catalog !== cache) setCatalog(cache);
      return;
    }
    let alive = true;
    loadCatalog()
      .then((data) => {
        if (alive) setCatalog(data);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [catalog]);
  return catalog;
}

/** Drop the cached catalog, for example after an upload. */
export function invalidateCatalog() {
  cache = null;
  pending = null;
}
