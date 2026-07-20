import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.metadataNoMatch", () => {
  it("ReasoningSteps_metadataNoMatch case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.metadataNoMatch("defined");
    expect(result).toMatchObject({"type": "metadata_no_match", "displayText": "No documents matched your filters.", "stage": "analyzing", "toolName": "defined"});
    expect(result.type).toEqual("metadata_no_match");
  });
});
