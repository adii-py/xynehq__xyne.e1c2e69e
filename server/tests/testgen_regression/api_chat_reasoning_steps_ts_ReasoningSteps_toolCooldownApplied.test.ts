import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.toolCooldownApplied", () => {
  it("ReasoningSteps_toolCooldownApplied case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.toolCooldownApplied("defined", 0, 0);
    expect(result).toMatchObject({"type": "tool_cooldown_applied", "displayText": "Skipping this tool for now. Trying a different approach.", "stage": "gathering", "toolName": "defined", "detail": "Failed 0x, cooling down for 0 turns"});
    expect(result.type).toEqual("tool_cooldown_applied");
  });
});
