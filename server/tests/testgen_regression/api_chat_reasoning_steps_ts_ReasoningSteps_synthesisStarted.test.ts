import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_a8d370", () => {
  it("f2p_af0fd3", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.synthesisStarted("test");
    expect(result).toMatchObject({"type": "synthesis_started", "displayText": "Preparing your answer.", "stage": "preparing", "count": "test"});
    expect(result.type).toEqual("synthesis_started");
  });
});
