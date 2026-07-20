import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.rankingFailed", () => {
  it("ReasoningSteps_rankingFailed case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.rankingFailed(false, null);
    expect(result).toMatchObject({"type": "ranking_failed", "displayText": "Keeping all retrieved documents for analysis.", "stage": "analyzing"});
    expect(result.type).toEqual("ranking_failed");
  });
});
