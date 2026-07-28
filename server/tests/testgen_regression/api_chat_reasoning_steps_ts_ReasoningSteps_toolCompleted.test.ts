import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_a5a86b", () => {
  it("f2p_5dbde1", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.toolCompleted("defined", true);
    expect(result).toMatchObject({"type": "tool_completed", "displayText": "Search encountered an issue. Continuing with available results.", "stage": "gathering", "toolName": "defined"});
    expect(result.type).toEqual("tool_completed");
  });
});
