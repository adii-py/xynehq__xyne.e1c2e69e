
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
    delete: () => ({
      where: (..._args) => ({
        returning: async () => [{ id: 1 }],
        then: (resolve, reject) => Promise.resolve([{ id: 1 }]).then(resolve, reject),
      }),
      then: (resolve, reject) => Promise.resolve([{ id: 1 }]).then(resolve, reject),
    }),
    transaction: async (fn) => {
      const trx = drizzleTxnMock();
      return await fn(trx);
    },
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
const __tgExportNoop = async (..._a) => ({});

function __tgNativeDuckdbModule() {
  class Connection {
    all(_q, cb) { if (cb) cb(null, []); return Promise.resolve([]); }
    run(_q, cb) { if (cb) cb(null); return Promise.resolve(); }
    each(_q, cb) { if (cb) cb(null); return Promise.resolve(); }
    prepare() { return { run: () => {}, all: () => [], each: () => {}, finalize: () => {} }; }
    close(cb) { if (cb) cb(null); return Promise.resolve(); }
  }
  class Database {
    constructor(_p, cb) { if (typeof cb === "function") cb(null); }
    connect(cb) {
      const conn = new Connection();
      if (typeof cb === "function") cb(null, conn);
      return conn;
    }
    all(_q, cb) { if (cb) cb(null, []); return Promise.resolve([]); }
    run(_q, cb) { if (cb) cb(null); return Promise.resolve(); }
    close(cb) { if (cb) cb(null); return Promise.resolve(); }
    exec(_q, cb) { if (cb) cb(null); return Promise.resolve(); }
  }
  return { Database, Connection, default: { Database, Connection } };
}
function __tgNativeDuckdbAsyncModule() {
  const dbApi = () => ({
    all: async () => [],
    run: async () => {},
    exec: async () => {},
    close: async () => {},
    prepare: () => ({ all: async () => [], run: async () => {}, finalize: async () => {} }),
  });
  return {
    Database: class {
      static async create() { return dbApi(); }
      constructor() { return dbApi(); }
    },
    Connection: class {},
    default: { Database: class { static async create() { return dbApi(); } } },
  };
}

function fakeRequest(input) {
  const body = input?.body ?? input?.c?.body ?? {};
  const headers = input?.headers ?? input?.c?.headers ?? { "content-type": "application/json" };
  const query = input?.query ?? input?.c?.query ?? {};
  const params = input?.params ?? input?.c?.params ?? {};
  return {
    method: input?.method ?? input?.c?.method ?? "POST",
    url: input?.url ?? input?.c?.url ?? "/api/test",
    path: input?.path ?? input?.c?.path ?? "/api/test",
    headers,
    query,
    params,
    body,
    json: async () => body,
    text: async () => JSON.stringify(body),
    get(name) {
      const key = String(name || "").toLowerCase();
      for (const [k, v] of Object.entries(headers || {})) {
        if (String(k).toLowerCase() === key) return v;
      }
      return undefined;
    },
    header(name) {
      return this.get(name);
    },
    param(key) {
      return params?.[key] ?? "";
    },
  };
}

function fakeResponse() {
  const state = { statusCode: 200, body: null, headers: {} };
  return {
    status(code) { state.statusCode = code; return this; },
    json(data) { state.body = data; return this; },
    send(data) { state.body = data; return this; },
    end(data) { if (data !== undefined) state.body = data; return this; },
    setHeader(k, v) { state.headers[k] = v; return this; },
    set(k, v) { state.headers[k] = v; return this; },
    type(_t) { return this; },
    redirect(url) { state.body = { redirect: url }; return this; },
    get headersSent() { return false; },
    __state: state,
  };
}

function readableStreamMock() {
  return { [Symbol.asyncIterator]: async function* () {} };
}

function fakeHonoContext(input) {
  const src = input && typeof input === "object" ? input : {};
  const nested = src.c && typeof src.c === "object" && !Array.isArray(src.c) ? src.c : {};
  const body = src.body ?? nested.body ?? {};
  const store = new Map();
  const jwtPayload = src.jwtPayload ?? nested.jwtPayload ?? src.user ?? nested.user ?? {
    email: "test@example.com",
    workspaceId: 1,
    userId: 1,
    sub: "user-1",
    role: "admin",
    scopes: ["*"],
  };
  store.set("jwtPayload", jwtPayload);
  if (src.var && typeof src.var === "object") {
    for (const [k, v] of Object.entries(src.var)) store.set(k, v);
  }
  const req = fakeRequest({ ...nested, ...src, body });
  return {
    req,
    env: src.env ?? {},
    var: Object.fromEntries(store),
    json: (data, status) => ({ data, status: status ?? 200 }),
    text: (text, status) => ({ text, status: status ?? 200 }),
    body: (data, status) => ({ data, status: status ?? 200 }),
    html: (html, status) => ({ html, status: status ?? 200 }),
    redirect: (url, status) => ({ redirect: url, status: status ?? 302 }),
    get: (key) => (store.has(key) ? store.get(key) : (key === "jwtPayload" ? jwtPayload : undefined)),
    set: (key, val) => { store.set(key, val); },
    header: (name, value) => {
      if (value !== undefined) return;
      return req.get?.(name);
    },
    param: (key) => (src.params?.[key] ?? nested.params?.[key] ?? ""),
    query: (key) => (src.query?.[key] ?? nested.query?.[key] ?? ""),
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

      mock.module("canvas", () => {
        class Canvas {
          width = 0; height = 0;
          constructor(w = 0, h = 0) { this.width = w; this.height = h; }
          getContext() {
            return {
              canvas: this,
              measureText: (text) => ({ width: String(text ?? "").length }),
              fillText: () => {}, drawImage: () => {},
              getImageData: () => ({
                data: new Uint8ClampedArray(),
                width: this.width,
                height: this.height,
              }),
              putImageData: () => {}, save: () => {}, restore: () => {},
              beginPath: () => {}, closePath: () => {},
              moveTo: () => {}, lineTo: () => {},
              stroke: () => {}, fill: () => {},
              clearRect: () => {}, fillRect: () => {},
            };
          }
          toBuffer() { return Buffer.from(""); }
          createPNGStream() { return { on: () => {} }; }
        }
        class Image { src = ""; width = 0; height = 0; }
        class ImageData {
          constructor(data = new Uint8ClampedArray(), width = 0, height = 0) {
            this.data = data; this.width = width; this.height = height;
          }
        }
        const createCanvas = (w, h) => new Canvas(w, h);
        return {
          Canvas, Image, ImageData, createCanvas,
          createImageData: (data, w, h) => new ImageData(data, w, h),
          loadImage: async () => new Image(),
          registerFont: () => {},
          deregisterAllFonts: () => {},
          default: { Canvas, Image, ImageData, createCanvas },
        };
      });

      mock.module("@/search/vespa", () => ({
        search: async () => ({ root: { children: [] } }),
        vespaClient: { search: async () => ({ root: { children: [] } }) },
        DeleteDocument: __tgExportNoop,
        GetDocument: __tgExportNoop,
        GetDocumentsByDocIds: __tgExportNoop,
        GetRandomDocument: __tgExportNoop,
        HybridDefaultProfile: __tgExportNoop,
        IfMailDocExist: __tgExportNoop,
        SearchEmailThreads: __tgExportNoop,
        SearchVespaThreads: __tgExportNoop,
        UpdateDocument: __tgExportNoop,
        UpdateDocumentPermissions: __tgExportNoop,
        UpdateEventCancelledInstances: __tgExportNoop,
        autocomplete: __tgExportNoop,
        checkIfDataSourceFileExistsByNameAndId: __tgExportNoop,
        deduplicateAutocomplete: __tgExportNoop,
        fetchAllDataSourceFilesByName: __tgExportNoop,
        fetchSlackEntity: __tgExportNoop,
        getAllDocumentsForAgent: __tgExportNoop,
        getDataSourceByNameAndCreator: __tgExportNoop,
        getDataSourcesByCreator: __tgExportNoop,
        getDocumentOrNull: __tgExportNoop,
        getFolderItems: __tgExportNoop,
        getItems: __tgExportNoop,
        getTimestamp: __tgExportNoop,
        groupVespaSearch: __tgExportNoop,
        groupVespaSearchKnowledgeBase: __tgExportNoop,
        ifDocumentsExist: __tgExportNoop,
        ifDocumentsExistInChatContainer: __tgExportNoop,
        ifDocumentsExistInSchema: __tgExportNoop,
        ifMailDocumentsExist: __tgExportNoop,
        insert: __tgExportNoop,
        insertDataSource: __tgExportNoop,
        insertDataSourceFile: __tgExportNoop,
        insertDocument: __tgExportNoop,
        insertUser: __tgExportNoop,
        insertWithRetry: __tgExportNoop,
        searchChatMemory: __tgExportNoop,
        searchCollectionRAG: __tgExportNoop,
        searchEpisodicMemory: __tgExportNoop,
        searchGoogleApps: __tgExportNoop,
        searchSlackInVespa: __tgExportNoop,
        searchSlackMessages: __tgExportNoop,
        searchUsersByNamesAndEmails: __tgExportNoop,
        searchVespa: __tgExportNoop,
        searchVespaAgent: __tgExportNoop,
        searchVespaInFiles: __tgExportNoop,
        searchVespaKnowledgeBase: __tgExportNoop,
        updateUserQueryHistory: __tgExportNoop,
        default: {
          search: async () => ({ root: { children: [] } }),
          insertDataSourceFile: __tgExportNoop,
          insertWithRetry: __tgExportNoop,
          ifMailDocumentsExist: async () => ({}),
          GetDocumentsByDocIds: async () => [],
        },
      }));

      mock.module("duckdb", () => __tgNativeDuckdbModule());
      mock.module("duckdb-async", () => __tgNativeDuckdbAsyncModule());

      mock.module("@/config", () => ({
        default: {
          JwtPayloadKey: "jwtPayload",
          getDatabaseUrl: () => (
            process.env.DATABASE_URL
            || "postgres://test:test@127.0.0.1:5432/test"
          ),
          engine: "postgres",
          host: "http://localhost:3000",
          port: 3000,
          vespaBaseHost: "127.0.0.1",
          DefaultLLM: "mock-model",
          defaultFastModel: "mock-fast",
          defaultBestModel: "mock-best",
          vespaEndpoint: {
            feedEndpoint: "http://127.0.0.1:8080",
            queryEndpoint: "http://127.0.0.1:8081",
          },
        },
        CLUSTER: "my_content",
        IMAGE_CONTEXT_CONFIG: { enabled: false, recencyWindow: 2, maxImagesPerCall: 5, alwaysIncludeAttachments: false, maxImagesPerFile: 2 },
        MEMORY_CONFIG: { WORKING_MEMORY_MESSAGES: 6, MAX_CHAT_MEMORY_CHUNKS: 6, MAX_EPISODIC_MEMORIES: 6 },
        NAMESPACE: "namespace",
        parseOCRProviders: () => [],
        JwtPayloadKey: "jwtPayload",
      }));

      mock.module("postgres", () => {
        const sql = Object.assign(
          async () => [{ "?column?": 1 }],
          {
            end: async () => {},
            begin: async (fn) => fn(sql),
            json: (v) => v,
            array: (v) => v,
          },
        );
        const factory = () => sql;
        factory.default = factory;
        return { default: factory, postgres: factory };
      });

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
        const state = mod.createInitialXyneState(step.email || "test@example.com", step.workspaceId || "ws-1");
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

describe("api/chat/pi-mono/fragment-utils.ts::mergeFragmentLists", () => {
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
  },
  {
    "kind": "register_session",
    "module": "@/api/chat/pi-mono/adapter",
    "sessionId": "session-1",
    "workspaceId": "ws-1",
    "userId": "user-1",
    "email": "test@example.com",
    "message": "state-exploration",
    "agentId": "0"
  },
  {
    "kind": "register_session",
    "module": "@/api/chat/pi-mono/adapter",
    "sessionId": "session-abc123",
    "workspaceId": "workspace-1",
    "userId": "user-test",
    "email": "user@example.com",
    "message": "state-exploration",
    "agentId": "1"
  }
]);
});

  it("mergeFragmentLists boundary", async () => {
    const mod = await import("@/api/chat/pi-mono/fragment-utils");
    const result = mod.mergeFragmentLists({"id": "frag-1", "content": "fragment content", "source": "agent", "score": 1}, {"id": "frag-1", "content": "fragment content", "source": "agent", "score": 1});
    expect(result).toMatchObject({"id": "frag-1", "content": "fragment content", "source": "agent", "score": 1});
    expect(result.id).toEqual("frag-1");
  });
});
