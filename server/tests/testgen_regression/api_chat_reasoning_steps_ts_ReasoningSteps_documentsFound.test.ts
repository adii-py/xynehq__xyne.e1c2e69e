import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/reasoning-steps.ts::ReasoningSteps.documentsFound", () => {
  it("ReasoningSteps_documentsFound case 0", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.documentsFound("defined", null);
    expect(result).toMatchObject({"type": "documents_found", "displayText": "Found defined relevant documents. Selecting the most useful ones for analysis.", "stage": "gathering", "count": "defined"});
    expect(result.type).toEqual("documents_found");
  });
});
