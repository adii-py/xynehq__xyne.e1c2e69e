import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.toolCompleted", () => {
  it("ReasoningSteps_toolCompleted case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.toolCompleted("defined", true);
    expect(result).toMatchObject({"type": "tool_completed", "displayText": "Search encountered an issue. Continuing with available results.", "stage": "gathering", "toolName": "defined"});
    expect(result.type).toEqual("tool_completed");
  });
});
