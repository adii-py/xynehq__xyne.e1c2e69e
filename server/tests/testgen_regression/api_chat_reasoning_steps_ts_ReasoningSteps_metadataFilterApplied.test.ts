import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_39e4a4", () => {
  it("f2p_d7db31", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.metadataFilterApplied(false, null);
    expect(result).toMatchObject({"type": "metadata_filter_applied", "displayText": "Detected filters but found no clearly matching documents.", "stage": "analyzing"});
    expect(result.type).toEqual("metadata_filter_applied");
  });
});
