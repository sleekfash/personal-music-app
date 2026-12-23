export const STORAGE_ESTIMATE_DISCLAIMER =
  "Browser storage estimates are approximate and are not guaranteed free space.";

export type StorageEstimateResult =
  | {
      supported: true;
      usageBytes: number | null;
      quotaBytes: number | null;
      usageRatio: number | null;
      disclaimer: typeof STORAGE_ESTIMATE_DISCLAIMER;
    }
  | { supported: false; reason: "unsupported" }
  | { supported: false; reason: "estimate-failed"; error: unknown };

function toByteCount(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

export async function getStorageEstimate(): Promise<StorageEstimateResult> {
  const storage = typeof navigator !== "undefined" ? navigator.storage : undefined;
  if (!storage || typeof storage.estimate !== "function") {
    return { supported: false, reason: "unsupported" };
  }

  try {
    const estimate = await storage.estimate();
    const usageBytes = toByteCount(estimate.usage);
    const quotaBytes = toByteCount(estimate.quota);
    const usageRatio =
      usageBytes !== null && quotaBytes !== null && quotaBytes > 0
        ? usageBytes / quotaBytes
        : null;
    return {
      supported: true,
      usageBytes,
      quotaBytes,
      usageRatio,
      disclaimer: STORAGE_ESTIMATE_DISCLAIMER,
    };
  } catch (error) {
    return { supported: false, reason: "estimate-failed", error };
  }
}
