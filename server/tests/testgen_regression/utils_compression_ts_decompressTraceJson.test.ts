import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("utils/compression.ts::decompressTraceJson", () => {
  it("decompressTraceJson throw case 0", async () => {
    const mod = await import("@/utils/compression");
    await expect(async () => { await mod.decompressTraceJson({"id": 1, "name": "test"}); }).toThrow();
  });
});
