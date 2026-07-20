import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.documentsRanking", () => {
  it("ReasoningSteps_documentsRanking case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.documentsRanking("defined");
    expect(result).toMatchObject({"type": "documents_ranking", "displayText": "Ranking results by relevance.", "stage": "analyzing", "toolName": "defined"});
    expect(result.type).toEqual("documents_ranking");
  });
});
