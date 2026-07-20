import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/knowledgeBaseSelections.ts::buildKnowledgeBaseCollectionSelections", () => {
  it("buildKnowledgeBaseCollectionSelections case 0", async () => {
    const mod = await import("@/api/chat/knowledgeBaseSelections");
    const result = await mod.buildKnowledgeBaseCollectionSelections({"scope": {}, "email": "test", "selectedItems": {}, "pathExtractedInfo": {}, "publicAgents": []});
    expect(result).toEqual([]);
  });
});
