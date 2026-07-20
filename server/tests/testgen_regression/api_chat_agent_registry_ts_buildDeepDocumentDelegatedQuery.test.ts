import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/agent-registry.ts::buildDeepDocumentDelegatedQuery", () => {
  it("buildDeepDocumentDelegatedQuery case 0", async () => {
    const mod = await import("@/api/chat/agent-registry");
    const result = mod.buildDeepDocumentDelegatedQuery({"documentId": "doc-1", "task": "summarize", "offsets": [], "docId": {}}, null);
    expect(result).toEqual("Document ID: [object Object]\n\n\nTask: undefined\n\nStarting offsets: none\n");
  });
});
