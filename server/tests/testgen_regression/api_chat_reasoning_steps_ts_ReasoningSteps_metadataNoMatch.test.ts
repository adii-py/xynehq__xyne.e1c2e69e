import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_7bf7fc", () => {
  it("f2p_31d4d7", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.metadataNoMatch("defined");
    expect(result).toMatchObject({"type": "metadata_no_match", "displayText": "No documents matched your filters.", "stage": "analyzing", "toolName": "defined"});
    expect(result.type).toEqual("metadata_no_match");
  });
});
