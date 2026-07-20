import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.metadataFilterApplied", () => {
  it("ReasoningSteps_metadataFilterApplied case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.metadataFilterApplied(false, null);
    expect(result).toMatchObject({"type": "metadata_filter_applied", "displayText": "Detected filters but found no clearly matching documents.", "stage": "analyzing"});
    expect(result.type).toEqual("metadata_filter_applied");
  });
});
