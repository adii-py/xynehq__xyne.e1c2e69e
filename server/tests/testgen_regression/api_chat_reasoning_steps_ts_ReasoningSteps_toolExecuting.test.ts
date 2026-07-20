import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.toolExecuting", () => {
  it("ReasoningSteps_toolExecuting case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.toolExecuting("defined", null);
    expect(result).toMatchObject({"type": "tool_executing", "displayText": "Searching for information.", "stage": "gathering", "toolName": "defined"});
    expect(result.type).toEqual("tool_executing");
  });
});
