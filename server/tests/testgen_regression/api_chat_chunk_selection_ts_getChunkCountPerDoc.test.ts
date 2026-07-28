import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_d3e633", () => {
  it("f2p_022dc0", async () => {
    const mod = await import("@/api/chat/chunk-selection");
    const result = await mod.getChunkCountPerDoc([1], 0, "", null);
    expect(result).toEqual([0]);
    expect(result.length).toBe(1);
  });
});
