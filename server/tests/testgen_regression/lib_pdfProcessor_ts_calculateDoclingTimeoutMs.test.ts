import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_8a46ab", () => {
  it("f2p_d71423", async () => {
    const mod = await import("@/lib/pdfProcessor");
    const result = mod.calculateDoclingTimeoutMs("", 0, 0);
    expect(result).toMatchObject({"pageCount": 0, "timeoutMs": 1800000, "usedFallbackTimeout": true});
    expect(result.pageCount).toBe(0);
  });
});
