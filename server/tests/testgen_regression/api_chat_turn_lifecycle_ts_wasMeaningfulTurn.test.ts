import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_036569", () => {
  it("f2p_4624f9", async () => {
    const mod = await import("@/api/chat/turn-lifecycle");
    const result = mod.wasMeaningfulTurn({"expectations": {"toolName": "test", "expectation": {"goal": "test", "successCriteria": [], "failureSignals": [], "stopCondition": "test", "evidencePlan": "test"}}, "toolOutputs": {"toolCallId": "test", "toolName": "test", "arguments": {}, "status": {}, "resultSummary": "test", "query": "test", "rawDocuments": {"docId": "test", "relevance": 1, "source": {"id": "[depth]", "text": "[depth]"}, "chunks": {"chunkKey": "[depth]", "content": "[depth]", "score": "[depth]"}, "vespaHit": {}}, "extractedImages": {"fileName": "test", "vespaImageScore": 1, "isUserAttachment": false, "docId": "test"}}, "syntheticDocs": {"docId": "test", "source": {"id": "cite-1", "text": "citation"}, "chunks": {}, "signals": {"query": "test", "confidence": 1, "turn": 1, "toolName": "test"}, "maxScore": 1, "relevanceScore": 1, "vespaHit": {}, "cachedFragment": {"id": "test", "content": "test", "source": {"id": "[depth]", "text": "[depth]"}, "confidence": 1, "visibleChunkIndices": [], "imageFileNames": []}, "isSynthetic": false, "only": {}, "__truncated_keys__": 1}, "executionToolsCalled": 1, "todoWriteCalled": false, "turnStartedAt": 1});
    expect(result).toEqual(true);
  });
});
