import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_6a79bb", () => {
  it("f2p_d7dc63", async () => {
    const mod = await import("@/search/utils");
    const result = await mod.extractDriveIds({"id": 1, "name": "test", "selectedItem": {}, "collectionSelections": {}}, "a");
    expect(result).toEqual([]);
  });
});
