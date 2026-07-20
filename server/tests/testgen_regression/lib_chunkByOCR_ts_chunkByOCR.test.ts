import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("lib/chunkByOCR.ts::chunkByOCR", () => {
  it("chunkByOCR case 0", async () => {
    const mod = await import("@/lib/chunkByOCR");
    const result = await mod.chunkByOCR("defined", {}, {}, {});
    expect(result.chunks.length).toBe(0);
  });
});
