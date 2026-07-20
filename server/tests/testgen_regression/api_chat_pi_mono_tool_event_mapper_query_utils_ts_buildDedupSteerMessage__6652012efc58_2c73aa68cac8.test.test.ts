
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
process.env.LIVEKIT_API_KEY ??= 'test-livekit-key';
process.env.LIVEKIT_API_SECRET ??= 'test-livekit-secret';
process.env.LIVEKIT_URL ??= 'ws://localhost:7880';

process.env.REDIS_URL ??= "redis://127.0.0.1:6379";
process.env.VESPA_URL ??= "http://127.0.0.1:8080";
process.env.DATABASE_URL ??= "postgres://test:test@127.0.0.1:5432/test";
process.env.NODE_ENV ??= "test";
globalThis.fetch = async (input: RequestInfo | URL, _init?: RequestInit) => ({ ok: true, status: 200, json: async () => ({ access_token: 'mock-token' }), text: async () => '', headers: new Headers() });

function fakeRequest(input) {
  const body = input?.body ?? {};
  return {
    method: input?.method ?? "POST",
    url: input?.url ?? "/api/test",
    path: input?.path ?? "/api/test",
    headers: input?.headers ?? { "content-type": "application/json" },
    query: input?.query ?? {},
    params: input?.params ?? {},
    body,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

function fakeResponse() {
  const state = { statusCode: 200, body: null, headers: {} };
  return {
    status(code) { state.statusCode = code; return this; },
    json(data) { state.body = data; return this; },
    send(data) { state.body = data; return this; },
    setHeader(k, v) { state.headers[k] = v; },
    get headersSent() { return false; },
    __state: state,
  };
}

function readableStreamMock() {
  return { [Symbol.asyncIterator]: async function* () {} };
}

function fakeHonoContext(input) {
  const body = input?.body ?? {};
  const store = new Map();
  return {
    req: fakeRequest(input),
    json: async (data, status) => ({ data, status: status ?? 200 }),
    text: async (text, status) => ({ text, status: status ?? 200 }),
    get: (key) => store.get(key),
    set: (key, val) => { store.set(key, val); },
    header: () => ({}),
    param: (key) => (input?.params?.[key] ?? ""),
    query: (key) => (input?.query?.[key] ?? ""),
    body,
  };
}

function fakeFastifyReply() {
  const state = { statusCode: 200, payload: null };
  return {
    status(code) { state.statusCode = code; return this; },
    send(payload) { state.payload = payload; return this; },
    code(n) { state.statusCode = n; return this; },
    __state: state,
  };
}

async function ensureInfraMocks() {
  try {
    const { mock } = await import("bun:test");
    if (!(globalThis as any).__testgenInfraMocked) {
      mock.module("ioredis", () => ({
        default: class Redis {
          constructor() {}
          get = async () => null;
          set = async () => "OK";
          quit = async () => "OK";
          on() { return this; }
          connect = async () => this;
          duplicate() { return this; }
        },
      }));
      mock.module("@/search/vespa", () => ({
        search: async () => ({ root: { children: [] } }),
        vespaClient: { search: async () => ({ root: { children: [] } }) },
      }));
      mock.module("@/metrics/sharedRegistry", () => ({
        default: {
          register: () => {},
          registerMetric: () => {},
          metrics: async () => "",
        },
      }));
      (globalThis as any).__testgenInfraMocked = true;
    }
  } catch (_e) {}
}

async function applyProviderPrelude(steps) {
  if (!steps || !steps.length) return;
  for (const step of steps) {
    if (step.kind === "ensure_infra") {
      await ensureInfraMocks();
    } else if (step.kind === "ensure_db") {
      await ensureDbMock();
    } else if (step.kind === "register_session") {
      await ensureInfraMocks();
      const mod = await import(step.module);
      if (typeof mod.createInitialXyneState === "function") {
        const state = mod.createInitialXyneState(
          step.email || "test@example.com",
          step.workspaceId || "ws-1",
          step.userId || "user-1",
          step.sessionId || "session-1",
          step.message || "hello",
          step.agentId || "0",
        );
        if (typeof mod.registerSession === "function") {
          mod.registerSession(step.sessionId || "session-1", state);
        }
      }
    } else if (step.kind === "import_warmup") {
      try { await import(step.module); } catch (_e) {}
    } else if (step.kind === "set_env") {
      for (const [k, v] of Object.entries(step.vars || {})) {
        process.env[k] ??= String(v);
      }
    }
  }
}
import { describe, it, expect, mock, beforeAll } from "bun:test";

const __testgenDb = drizzleTxnMock();
mock.module("@/db/client", () => ({ db: __testgenDb }));


describe("api/chat/pi-mono/tool-event-mapper/query-utils.ts::buildDedupSteerMessage", () => {
beforeAll(async () => {
  await ensureInfraMocks();
  await applyProviderPrelude([
  {
    "kind": "register_session",
    "module": "@/api/chat/pi-mono/adapter",
    "sessionId": "session-1"
  },
  {
    "kind": "ensure_infra"
  },
  {
    "kind": "import_warmup",
    "module": "@/db/connector"
  },
  {
    "kind": "import_warmup",
    "module": "@/integrations/google/index"
  },
  {
    "kind": "import_warmup",
    "module": "@/api/chat/pi-mono/adapter"
  },
  {
    "kind": "import_warmup",
    "module": "@/integrations/livekit/index"
  }
]);
});

  it("buildDedupSteerMessage branch_return_null", async () => {
    const mod = await import("@/api/chat/pi-mono/tool-event-mapper/query-utils");
    const result = mod.buildDedupSteerMessage(0, "", [{"id": 1}]);
    expect(result).toEqual("This search is 0% similar to a previous query: \"\".\n\nBefore making the next search, reflect:\n- What information have I already gathered?\n- What is still missing?\n- Can I narrow or redirect the search instead of repeating it?\n\nThen choose ONE of these strategies:\n\n1. Keyword Strategy\n- Use NEW keywords (avoid: [object Object])\n- Use synonyms or alternative terminology from retrieved documents\n- Focus on a different aspect (cause, impact, exception, comparison)\n\n2. Filter Strategy (HIGH VALUE)\n- Narrow the search using filters:\n  - specific file, folder, or collection\n  - paths discovered via previous `ls` or results\n- Target only the most relevant documents instead of broad search\n\n3. Exploration Strategy\n- Search a related concept not directly mentioned in the query\n- Follow entities, definitions, or references found in previous results\n\nImportant:\n- Do NOT rephrase the same query\n- If relevant documents are already identified, prefer using filters over rewriting the query\n\nThe best next step may not be a new query \u2014 it may be a more precise search scope.");
  });
  it("buildDedupSteerMessage mutate_overlapPercentage_num_max_safe", async () => {
    const mod = await import("@/api/chat/pi-mono/tool-event-mapper/query-utils");
    const result = mod.buildDedupSteerMessage(9007199254740991, "", [{"id": 1}]);
    expect(result).toEqual("This search is 9007199254740991% similar to a previous query: \"\".\n\nBefore making the next search, reflect:\n- What information have I already gathered?\n- What is still missing?\n- Can I narrow or redirect the search instead of repeating it?\n\nThen choose ONE of these strategies:\n\n1. Keyword Strategy\n- Use NEW keywords (avoid: [object Object])\n- Use synonyms or alternative terminology from retrieved documents\n- Focus on a different aspect (cause, impact, exception, comparison)\n\n2. Filter Strategy (HIGH VALUE)\n- Narrow the search using filters:\n  - specific file, folder, or collection\n  - paths discovered via previous `ls` or results\n- Target only the most relevant documents instead of broad search\n\n3. Exploration Strategy\n- Search a related concept not directly mentioned in the query\n- Follow entities, definitions, or references found in previous results\n\nImportant:\n- Do NOT rephrase the same query\n- If relevant documents are already identified, prefer using filters over rewriting the query\n\nThe best next step may not be a new query \u2014 it may be a more precise search scope.");
  });
  it("buildDedupSteerMessage mutate_overlapPercentage_num_minus_one", async () => {
    const mod = await import("@/api/chat/pi-mono/tool-event-mapper/query-utils");
    const result = mod.buildDedupSteerMessage(-2, "", [{"id": 1}]);
    expect(result).toEqual("This search is -2% similar to a previous query: \"\".\n\nBefore making the next search, reflect:\n- What information have I already gathered?\n- What is still missing?\n- Can I narrow or redirect the search instead of repeating it?\n\nThen choose ONE of these strategies:\n\n1. Keyword Strategy\n- Use NEW keywords (avoid: [object Object])\n- Use synonyms or alternative terminology from retrieved documents\n- Focus on a different aspect (cause, impact, exception, comparison)\n\n2. Filter Strategy (HIGH VALUE)\n- Narrow the search using filters:\n  - specific file, folder, or collection\n  - paths discovered via previous `ls` or results\n- Target only the most relevant documents instead of broad search\n\n3. Exploration Strategy\n- Search a related concept not directly mentioned in the query\n- Follow entities, definitions, or references found in previous results\n\nImportant:\n- Do NOT rephrase the same query\n- If relevant documents are already identified, prefer using filters over rewriting the query\n\nThe best next step may not be a new query \u2014 it may be a more precise search scope.");
  });
});
