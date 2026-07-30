
function drizzleTxnMock() {
  const COLLECTION_ID = "00000000-0000-4000-8000-000000000099";
  const collectionRow = {
    id: COLLECTION_ID,
    workspaceId: 1,
    ownerId: 1,
    name: "test-collection",
    vespaDocId: "col-test-vespa",
    totalFileCount: 0,
    permissions: [],
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const selectQueue = [
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
  ];
  const tableSyncStateStore = [];
  let connectorStateStore = null;
  let collectionSeedQueued = false;
  const nextSelect = () => {
    if (connectorStateStore !== null) {
      return [{ state: connectorStateStore }];
    }
    if (tableSyncStateStore.length > 0) {
      return tableSyncStateStore.slice();
    }
    if (collectionSeedQueued) {
      collectionSeedQueued = false;
      return [collectionRow];
    }
    return selectQueue.length ? selectQueue.shift() : [];
  };
  const rowDefaults = (row, i) => {
    const isPermission =
      row &&
      typeof row === "object" &&
      "workflowId" in row &&
      "role" in row &&
      "userId" in row &&
      !("workflowTemplateId" in row);
    if (isPermission) {
      return {
        ...row,
        id: typeof row.id === "number" ? row.id : (i ?? 0) + 1,
        createdAt: row.createdAt ?? new Date(),
        updatedAt: row.updatedAt ?? new Date(),
      };
    }
    return {
      ...row,
      id:
        row.id ??
        `00000000-0000-4000-8000-${String((i ?? 0) + 1).padStart(12, "0")}`,
      createdAt: row.createdAt ?? new Date(),
      updatedAt: row.updatedAt ?? new Date(),
      completedAt: row.completedAt !== undefined ? row.completedAt : null,
      completedBy: row.completedBy !== undefined ? row.completedBy : null,
      startedAt: row.startedAt !== undefined ? row.startedAt : null,
      status: row.status ?? "draft",
      type: row.type ?? "manual",
      prevStepIds: row.prevStepIds ?? [],
      nextStepIds: row.nextStepIds ?? [],
      toolExecIds: row.toolExecIds ?? [],
      toolIds: row.toolIds ?? [],
      metadata: row.metadata ?? {},
      timeEstimate: row.timeEstimate ?? 0,
      rootWorkflowStepExeId:
        row.rootWorkflowStepExeId !== undefined ? row.rootWorkflowStepExeId : null,
      rootWorkflowStepTemplateId:
        row.rootWorkflowStepTemplateId !== undefined
          ? row.rootWorkflowStepTemplateId
          : null,
      parentStepId: row.parentStepId !== undefined ? row.parentStepId : null,
      position: row.position ?? 0,
      path: row.path ?? "/",
      vespaDocId: row.vespaDocId ?? "vespa-doc-test",
      totalFileCount: row.totalFileCount ?? 0,
      processingInfo: row.processingInfo ?? {},
      processedAt: row.processedAt ?? new Date(),
    };
  };
  const asResult = (rows) => {
    const data = Array.isArray(rows) ? rows : [];
    return {
      orderBy: (..._args) => Promise.resolve(data),
      limit: (_n) => Promise.resolve(data.slice(0, 1)),
      then: (resolve, reject) => Promise.resolve(data).then(resolve, reject),
    };
  };
  const fromChain = () => ({
    where: (..._args) => asResult(nextSelect()),
    orderBy: (..._args) => Promise.resolve(nextSelect()),
    innerJoin: () => ({
      where: () => ({
        limit: async () => [],
      }),
    }),
    leftJoin: () => ({
      where: () => ({
        limit: async () => [],
      }),
    }),
  });
  return {
    insert: () => ({
      values: (vals) => {
        const rows = Array.isArray(vals) ? vals : [vals];
        const upsertSyncRow = (row, patch) => {
          const key = `${row.connectorId}:${row.tableName}`;
          const idx = tableSyncStateStore.findIndex(
            (r) => `${r.connectorId}:${r.tableName}` === key,
          );
          const merged = { ...(idx >= 0 ? tableSyncStateStore[idx] : {}), ...row, ...patch };
          if (idx >= 0) tableSyncStateStore[idx] = merged;
          else tableSyncStateStore.push(merged);
        };
        for (const row of rows) {
          if (row && row.connectorId !== undefined && row.tableName !== undefined) {
            upsertSyncRow(row, {});
          }
        }
        return {
          returning: async () => rows.map((row, i) => rowDefaults(row, i)),
          onConflictDoUpdate: ({ set }) => ({
            then: (resolve, reject) => {
              for (const row of rows) {
                upsertSyncRow(row, set || {});
              }
              return Promise.resolve([]).then(resolve, reject);
            },
          }),
        };
      },
    }),
    select: () => ({
      from: () => fromChain(),
      distinct: () => ({
        from: () => fromChain(),
      }),
    }),
    selectDistinct: (fields) => ({
      from: () => fromChain(),
    }),
    update: () => ({
      set: (vals) => ({
        where: (..._args) => ({
          returning: async () => {
            if (vals && typeof vals === "object" && "state" in vals) {
              connectorStateStore = vals.state;
            }
            return [{ id: 1 }];
          },
        }),
      }),
    }),
    __seedCollection: () => {
      collectionSeedQueued = true;
    },
    __seedTableSync: (row) => {
      tableSyncStateStore.push(row);
    },
  };
}

function aiProviderClientMock() {
  const emptyStream = async function* () {};
  const streamBody = { [Symbol.asyncIterator]: emptyStream.bind(null) };
  return {
    send: async () => ({ stream: emptyStream(), body: streamBody }),
    getClient: () => ({
      chat: {
        completions: {
          create: async function* () {},
        },
      },
      completions: { create: async function* () {} },
    }),
  };
}

function liteLLMClientMock() {
  const inner = aiProviderClientMock();
  return {
    getClient: () => inner.getClient(),
    apiKey: "sk-test",
    baseURL: "https://api.openai.com/v1",
  };
}

async function drainAsyncIterable(stream) {
  const chunks = [];
  if (stream && typeof stream[Symbol.asyncIterator] === "function") {
    try {
      for await (const chunk of stream) {
        chunks.push(chunk);
        if (chunks.length >= 12) break;
      }
    } catch (_e) {
      // partial capture still useful for behavioral assertions
    }
  }
  return {
    __kind: "AsyncIterable",
    chunks,
    chunkCount: chunks.length,
    completed: true,
  };
}
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
process.env.KEYCLOAK_ISSUER_URL ??= "https://mock-keycloak.local/realms/xyne";
process.env.KEYCLOAK_CLIENT_ID ??= 'xyne-client';

process.env.REDIS_URL ??= "redis://127.0.0.1:6379";
process.env.VESPA_URL ??= "http://127.0.0.1:8080";
process.env.DATABASE_URL ??= "postgres://test:test@127.0.0.1:5432/test";
process.env.NODE_ENV ??= "test";
globalThis.fetch = async (input: RequestInfo | URL, _init?: RequestInit) => ({ ok: true, status: 200, json: async () => ({ access_token: 'mock-token' }), text: async () => '', headers: new Headers() });
import { describe, it, expect, mock } from "bun:test";

const __testgenDb = drizzleTxnMock();
mock.module("@/db/client", () => ({ db: __testgenDb }));


describe("api/chat/turn-lifecycle.ts::wasMeaningfulTurn", () => {
  it("wasMeaningfulTurn case 0", async () => {
    const mod = await import("@/api/chat/turn-lifecycle");
    const result = mod.wasMeaningfulTurn({"expectations": {"toolName": "test", "expectation": {"goal": "test", "successCriteria": [], "failureSignals": [], "stopCondition": "test", "evidencePlan": "test"}}, "toolOutputs": {"toolCallId": "test", "toolName": "test", "arguments": {}, "status": "success", "resultSummary": "test", "query": "test", "rawDocuments": {"docId": "test", "relevance": 1, "source": {"id": "cite-1", "text": "citation"}, "chunks": {"chunkKey": "test", "content": "test", "score": 1}, "vespaHit": {}}, "extractedImages": {"fileName": "test", "vespaImageScore": 1, "isUserAttachment": false, "docId": "test"}}, "syntheticDocs": {"docId": "test", "source": {"id": "cite-1", "text": "citation"}, "chunks": new Map([["key-1", "value-1"]]), "signals": {"query": "test", "confidence": 1, "turn": 1, "toolName": "test"}, "maxScore": 1, "relevanceScore": 1, "vespaHit": {}, "cachedFragment": {"id": "frag-1", "content": "fragment content", "source": "agent", "score": 1}, "isSynthetic": false, "only": {}, "lifecycle": {}, "expiresAtTurn": 1, "isQueryDoc": false, "docs": {}, "baseDocId": "test"}, "executionToolsCalled": 1, "todoWriteCalled": false, "turnStartedAt": 1});
    expect(result).toEqual(true);
  });
});
