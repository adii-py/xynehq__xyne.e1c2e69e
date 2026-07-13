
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

async function ensureDbMock() {
  try {
    const { mock } = await import("bun:test");
    if (!(globalThis as any).__testgenDbMocked) {
      const db = drizzleTxnMock();
      mock.module("@/db/client", () => ({ db }));
      (globalThis as any).__testgenDbMocked = true;
    }
  } catch (_e) {}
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

const __TG_MOCK_REGISTRY: Record<string, string> = {
  "@anthropic-ai/sdk": "mock.module(\"@anthropic-ai/sdk\", () => ({ default: class { messages={create:__tgAsyncFn}; } }));",
  "@aws-sdk/client-bedrock-runtime": "mock.module(\"@aws-sdk/client-bedrock-runtime\", () => ({ BedrockRuntimeClient: class { send=async()=>({ body: { transformToString: async()=>\"{}\" } }) }, InvokeModelCommand: class {} }));",
  "@aws-sdk/client-s3": "mock.module(\"@aws-sdk/client-s3\", () => ({ S3Client: class { send=async()=>({ Body: { transformToString: async()=>\"\" } }) }, GetObjectCommand: class {}, PutObjectCommand: class {} }));",
  "@azure/openai": "mock.module(\"@azure/openai\", () => ({ OpenAIClient: class { getChatCompletions=__tgAsyncFn } }));",
  "@prisma/client": "mock.module(\"@prisma/client\", () => ({ PrismaClient: class { constructor() {} $connect=async()=>{}; $disconnect=async()=>{}; } }));",
  "@slack/web-api": "mock.module(\"@slack/web-api\", () => ({ WebClient: class { constructor(){this.chat={postMessage:__tgAsyncFn}; this.conversations={replies:__tgAsyncFn};} } }));",
  "@xyne/vespa-ts": "mock.module(\"@xyne/vespa-ts\", () => ({ ...__tgVespaTypes(), default: class { search=async()=>({ root: { children: [] } }); } }));",
  "@xyne/vespa-ts/client": "mock.module(\"@xyne/vespa-ts/client\", () => ({ default: class { search=async()=>({ root: { children: [] } }); } }));",
  "@xyne/vespa-ts/mappers": "mock.module(\"@xyne/vespa-ts/mappers\", () => ({ getSortedScoredChunks: () => [], VespaSearchResponseToSearchResult: () => ({}) }));",
  "@xyne/vespa-ts/types": "mock.module(\"@xyne/vespa-ts/types\", () => __tgVespaTypes());",
  "amqplib": "mock.module(\"amqplib\", () => ({ connect: async () => ({ createChannel: async () => ({ assertQueue: async()=>({}), sendToQueue: ()=>true, consume: async()=>{} }) }) }));",
  "axios": "mock.module(\"axios\", () => ({ default: { get: __tgAsyncFn, post: __tgAsyncFn, create: () => ({ get: __tgAsyncFn, post: __tgAsyncFn }) } }));",
  "bullmq": "mock.module(\"bullmq\", () => ({ Queue: class { add=__tgAsyncFn; close=__tgAsyncFn }, Worker: class {} }));",
  "duckdb": "mock.module(\"duckdb\", () => __tgDuckdbModule());",
  "duckdb-async": "mock.module(\"duckdb-async\", () => ({ Database: class { static async create(){ return { all: async()=>[], run: async()=>{}, close: async()=>{}, prepare: ()=>({ all: async()=>[] }) }; } } }));",
  "google-auth-library": "mock.module(\"google-auth-library\", () => ({ OAuth2Client: class {}, JWT: class {} }));",
  "googleapis": "mock.module(\"googleapis\", () => ({ google: { auth: { OAuth2: class {} }, gmail: () => ({ users: { messages: { list: __tgAsyncFn } } }) } }));",
  "ioredis": "mock.module(\"ioredis\", () => ({ default: class Redis { constructor() {} get=async()=>null; set=async()=>\"OK\"; del=async()=>1; quit=async()=>\"OK\"; on(){return this;} connect=async()=>this; duplicate(){return this;} } }));",
  "jsonwebtoken": "mock.module(\"jsonwebtoken\", () => ({ default: { sign: ()=>\"token\", verify: ()=>({ sub: \"test\" }) }, sign: ()=>\"token\", verify: ()=>({ sub: \"test\" }) }));",
  "kafkajs": "mock.module(\"kafkajs\", () => ({ Kafka: class { producer(){return{connect:async()=>{},send:async()=>[],disconnect:async()=>{}}}; consumer(){return{connect:async()=>{},run:async()=>{},disconnect:async()=>{}}} } }));",
  "litellm": "mock.module(\"litellm\", () => ({ completion: __tgAsyncFn, acompletion: __tgAsyncFn }));",
  "openai": "mock.module(\"openai\", () => ({ default: class { constructor(){} chat={completions:{create:__tgAsyncGen}}; } }));",
  "p-limit": "mock.module(\"p-limit\", () => ({ default: (n) => (fn) => fn() }));",
  "pg": "mock.module(\"pg\", () => ({ default: class Pg { connect=async()=>({ query: async()=>({ rows: [] }), release: ()=>{} }); } }));",
  "postgres": "mock.module(\"postgres\", () => ({ default: __tgAsyncFn }));",
  "prom-client": "mock.module(\"prom-client\", () => ({ register: { registerMetric: ()=>{}, metrics: async()=>\"\" }, Registry: class { registerMetric(){} metrics=async()=>\"\" } }));",
  "secure-json-parse": "mock.module(\"secure-json-parse\", () => ({ default: (s) => JSON.parse(String(s)) }));",
  "socket.io": "mock.module(\"socket.io\", () => ({ Server: class { on(){return this;} emit(){} } }));",
  "ws": "mock.module(\"ws\", () => ({ default: class { constructor(){} on(){return this;} send(){} close(){} } }));",
};

const __TG_APPLIED = new Set<string>();

function __tgExtractFailedSpec(msg: string): string | null {
  const lower = msg.toLowerCase();
  if (lower.includes("duckdb.connection.prototype")) return "duckdb";
  const m1 = msg.match(/cannot find (?:module|package)\s+['"]([^'"]+)['"]/i);
  if (m1 && !m1[1].startsWith("@/") && !m1[1].startsWith(".")) return m1[1];
  const m2 = msg.match(/node_modules\/((?:@[^/]+\/[^/]+)|[^/]+)/);
  if (m2 && lower.includes("missing 'default' export")) return m2[1];
  const m3 = msg.match(/node_modules\/((?:@[^/]+\/[^/]+)|[^/]+)/i);
  if (m3 && lower.includes("export named")) return m3[1];
  return null;
}

async function __tgApplyMock(spec: string): Promise<boolean> {
  if (__TG_APPLIED.has(spec)) return false;
  const code = __TG_MOCK_REGISTRY[spec];
  if (!code) return false;
  try {
    const { mock } = await import("bun:test");
    const apply = new Function("mock", code);
    apply(mock);
    __TG_APPLIED.add(spec);
    (globalThis as any).__testgenMockCache ??= {};
    (globalThis as any).__testgenMockCache[spec] = true;
    return true;
  } catch (_e) {
    return false;
  }
}

async function importReactive(spec: string, maxAttempts = 6): Promise<any> {
  let lastErr: unknown;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      return await import(spec);
    } catch (e: any) {
      lastErr = e;
      const msg = String(e?.message || e);
      const failed = __tgExtractFailedSpec(msg);
      if (!failed || failed.startsWith("@/") || failed.startsWith(".")) break;
      const applied = await __tgApplyMock(failed);
      if (!applied) break;
    }
  }
  throw lastErr;
}
import { describe, it, expect, mock, beforeAll } from "bun:test";


describe("api/chat/reasoning-steps.ts::ReasoningSteps.metadataFilterApplied", () => {
beforeAll(async () => {
  process.env["NODE_ENV"] ??= "test";
  process.env["DATABASE_URL"] ??= "postgres://test:test@127.0.0.1:5432/test";
  process.env["LIVEKIT_API_KEY"] ??= "test-livekit-key";
  process.env["LIVEKIT_API_SECRET"] ??= "test-livekit-secret";
  process.env["LIVEKIT_URL"] ??= "ws://localhost:7880";
  process.env["KEYCLOAK_ISSUER_URL"] ??= "https://mock-keycloak.local/realms/xyne";
  process.env["KEYCLOAK_CLIENT_ID"] ??= "xyne-client";
});

  it("ReasoningSteps_metadataFilterApplied normal_path", async () => {
    await applyProviderPrelude([{"kind": "ensure_infra"}, {"kind": "import_warmup", "module": "@/db/connector"}, {"kind": "import_warmup", "module": "@/integrations/google/index"}, {"kind": "import_warmup", "module": "@/api/chat/pi-mono/adapter"}, {"kind": "import_warmup", "module": "@/integrations/livekit/index"}]);
    
    const mod = await importReactive("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.metadataFilterApplied("OTHER", null);
    expect(result).toMatchObject({"type": "metadata_filter_applied", "displayText": "Applying your filters before ranking.", "stage": "analyzing"});
  });
  it("ReasoningSteps_metadataFilterApplied normal_path", async () => {
    await applyProviderPrelude([{"kind": "ensure_infra"}, {"kind": "import_warmup", "module": "@/db/connector"}, {"kind": "import_warmup", "module": "@/integrations/google/index"}, {"kind": "import_warmup", "module": "@/api/chat/pi-mono/adapter"}, {"kind": "import_warmup", "module": "@/integrations/livekit/index"}]);
    
    const mod = await importReactive("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.metadataFilterApplied(true, true, ["fill_required:hasCompliantCandidates"], [{"kind": "ensure_infra"}, {"kind": "import_warmup", "module": "@/db/connector"}, {"kind": "import_warmup", "module": "@/integrations/google/index"}, {"kind": "import_warmup", "module": "@/api/chat/pi-mono/adapter"}, {"kind": "import_warmup", "module": "@/integrations/livekit/index"}]);
    expect(result).toMatchObject({"type": "metadata_filter_applied", "displayText": "Applying your filters before ranking.", "stage": "analyzing", "toolName": true});
  });
  it("ReasoningSteps_metadataFilterApplied normal_path", async () => {
    await applyProviderPrelude([{"kind": "ensure_infra"}, {"kind": "import_warmup", "module": "@/db/connector"}, {"kind": "import_warmup", "module": "@/integrations/google/index"}, {"kind": "import_warmup", "module": "@/api/chat/pi-mono/adapter"}, {"kind": "import_warmup", "module": "@/integrations/livekit/index"}]);
    
    const mod = await importReactive("@/api/chat/reasoning-steps");
    const result = mod.ReasoningSteps.metadataFilterApplied(true, "");
    expect(result).toMatchObject({"type": "metadata_filter_applied", "displayText": "Applying your filters before ranking.", "stage": "analyzing", "toolName": ""});
  });
});
