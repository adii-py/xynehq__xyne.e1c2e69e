import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_166406", () => {
  it("f2p_2a55b6", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.toolExecuting("defined", null);
    expect(result).toMatchObject({"type": "tool_executing", "displayText": "Searching for information.", "stage": "gathering", "toolName": "defined"});
    expect(result.type).toEqual("tool_executing");
  });
});
