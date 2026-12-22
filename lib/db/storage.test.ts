import { afterEach, describe, expect, it, vi } from "vitest";
import { getStorageEstimate, STORAGE_ESTIMATE_DISCLAIMER } from "./storage";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("browser storage estimate", () => {
  it("reports when storage estimates are not supported", async () => {
    vi.stubGlobal("navigator", {});

    await expect(getStorageEstimate()).resolves.toEqual({
      supported: false,
      reason: "unsupported",
    });
  });

  it("returns an approximate estimate with a usage ratio", async () => {
    vi.stubGlobal("navigator", {
      storage: {
        estimate: vi.fn().mockResolvedValue({ usage: 1024, quota: 4096 }),
      },
    });

    await expect(getStorageEstimate()).resolves.toEqual({
      supported: true,
      usageBytes: 1024,
      quotaBytes: 4096,
      usageRatio: 0.25,
      disclaimer: STORAGE_ESTIMATE_DISCLAIMER,
    });
  });

  it("handles an estimate failure explicitly", async () => {
    const error = new Error("estimate failed");
    vi.stubGlobal("navigator", {
      storage: {
        estimate: vi.fn().mockRejectedValue(error),
      },
    });

    await expect(getStorageEstimate()).resolves.toEqual({
      supported: false,
      reason: "estimate-failed",
      error,
    });
  });
});
