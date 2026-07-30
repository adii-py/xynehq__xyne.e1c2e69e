import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_320c89", () => {
  it("f2p_c9e3d0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.rankingFailed(false, null);
    expect(result).toMatchObject({"type": "ranking_failed", "displayText": "Keeping all retrieved documents for analysis.", "stage": "analyzing"});
    expect(result.type).toEqual("ranking_failed");
  });
});
