import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.synthesisStarted", () => {
  it("ReasoningSteps_synthesisStarted case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.synthesisStarted("test");
    expect(result).toMatchObject({"type": "synthesis_started", "displayText": "Preparing your answer.", "stage": "preparing", "count": "test"});
    expect(result.type).toEqual("synthesis_started");
  });
});
