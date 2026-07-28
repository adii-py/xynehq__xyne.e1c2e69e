import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_55a39a", () => {
  it("f2p_ef154b", async () => {
    const mod = await import("@/api/chat/utils");
    const result = mod.collectReferencedFileIdsUntilCompaction([1]);
    expect(result).toEqual([]);
  });
});
