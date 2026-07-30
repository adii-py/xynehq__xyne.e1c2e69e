process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
import { describe, it, expect } from "bun:test";

describe("api/chat/turn-lifecycle.ts::wasPlanOnlyTurn", () => {
  it("wasPlanOnlyTurn case 0", async () => {
    const mod = await import("@/api/chat/turn-lifecycle");
    const result = mod.wasPlanOnlyTurn({"expectations": {"toolName": "test", "expectation": {"goal": "test", "successCriteria": [], "failureSignals": [], "stopCondition": "test", "evidencePlan": "test"}}, "toolOutputs": {"toolCallId": "test", "toolName": "test", "arguments": {}, "status": {}, "resultSummary": "test", "query": "test", "rawDocuments": {"docId": "test", "relevance": 1, "source": {"id": "cite-1", "text": "citation"}, "chunks": {"chunkKey": "test", "content": "test", "score": 1}, "vespaHit": {}}, "extractedImages": {"fileName": "test", "vespaImageScore": 1, "isUserAttachment": false, "docId": "test"}}, "syntheticDocs": {"docId": "test", "source": {"id": "cite-1", "text": "citation"}, "chunks": {}, "signals": {"query": "test", "confidence": 1, "turn": 1, "toolName": "test"}, "maxScore": 1, "relevanceScore": 1, "vespaHit": {}, "cachedFragment": {"id": "test", "content": "test", "source": {"id": "cite-1", "text": "citation"}, "confidence": 1, "visibleChunkIndices": [], "imageFileNames": []}, "isSynthetic": false, "only": {}, "lifecycle": {}, "expiresAtTurn": 1, "isQueryDoc": false, "docs": {}, "baseDocId": "test"}, "executionToolsCalled": 1, "todoWriteCalled": false, "turnStartedAt": 1});
    expect(result).toEqual(false);
  });
});
