import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_7bdd17", () => {
  it("f2p_1a3924", async () => {
    const mod = await import("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.documentsFound("defined", null);
    expect(result).toMatchObject({"type": "documents_found", "displayText": "Found defined relevant documents. Selecting the most useful ones for analysis.", "stage": "gathering", "count": "defined"});
    expect(result.type).toEqual("documents_found");
  });
});
