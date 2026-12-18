const colorCache = new Map<string, string>();

function rgbToHex(r: number, g: number, b: number) {
  const to = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** Read a cover image and return a readable accent color taken from it. */
export function getDominantColor(src: string, fallback = "#8b5cf6"): Promise<string> {
  if (!src) return Promise.resolve(fallback);
  const cached = colorCache.get(src);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const size = 28;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return resolve(fallback);
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let weight = 0;
        const buckets = new Map<string, { r: number; g: number; b: number; n: number }>();
        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 200) continue;
          const pr = data[i];
          const pg = data[i + 1];
          const pb = data[i + 2];
          const max = Math.max(pr, pg, pb);
          const min = Math.min(pr, pg, pb);
          const sat = max === 0 ? 0 : (max - min) / max;
          const light = (max + min) / 510;
          // Skip near-black, near-white, and dull pixels.
          if (light < 0.08 || light > 0.94 || sat < 0.12) continue;
          const w = sat * (1 - Math.abs(light - 0.5));
          r += pr * w;
          g += pg * w;
          b += pb * w;
          weight += w;
          const key = `${pr >> 5}-${pg >> 5}-${pb >> 5}`;
          const bucket = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
          bucket.r += pr;
          bucket.g += pg;
          bucket.b += pb;
          bucket.n += 1;
          buckets.set(key, bucket);
        }
        let hex: string;
        if (weight > 0) {
          hex = rgbToHex(r / weight, g / weight, b / weight);
        } else {
          // Fallback: use the most common bucket.
          let top: { r: number; g: number; b: number; n: number } | null = null;
          for (const bucket of buckets.values()) if (!top || bucket.n > top.n) top = bucket;
          hex = top ? rgbToHex(top.r / top.n, top.g / top.n, top.b / top.n) : fallback;
        }
        colorCache.set(src, hex);
        resolve(hex);
      } catch {
        resolve(fallback);
      }
    };
    img.onerror = () => resolve(fallback);
    img.src = src;
  });
}

/** Add alpha (0..1) to a hex color and return an rgba string. */
export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return `rgba(139, 92, 246, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
