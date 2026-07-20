import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.toolPlanningMessage", () => {
  it("ReasoningSteps_toolPlanningMessage case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.toolPlanningMessage("example-value");
    expect(result).toMatchObject({"type": "log_message", "displayText": "Deciding which sources to search.", "stage": "understanding"});
    expect(result.type).toEqual("log_message");
  });
});
