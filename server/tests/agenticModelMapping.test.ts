import { beforeAll, describe, expect, mock, test } from "bun:test"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child() {
    return mockLogger
  },
}

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  getLoggerWithChild: () => () => mockLogger,
  Subsystem: {
    Chat: "Chat",
    Api: "Api",
    Utils: "Utils",
    AI: "AI",
    Vespa: "Vespa",
  },
}))

mock.module("@/config", () => ({
  default: {
    JwtPayloadKey: "jwtKey",
    defaultBestModel: "claude-sonnet-4-6",
    LiteLLMBaseUrl: "https://litellm.example.com",
    LiteLLMApiKey: "test-key",
    piMonoSessionsDir: "/tmp/pi-mono-sessions-test",
  },
}))

mock.module("@/tracer", () => ({
  getTracer: () => ({
    startSpan: () => ({
      setAttribute: mock(() => {}),
      end: mock(() => {}),
    }),
    serializeToJson: () => "{}",
  }),
}))

mock.module("@/db/client", () => ({
  db: {},
}))

mock.module("@/db/user", () => ({
  getUserAndWorkspaceByEmail: mock(async () => ({
    user: { id: 1, email: "user@example.com", timeZone: "UTC" },
    workspace: { id: 2, externalId: "ws-ext-1" },
  })),
}))

mock.module("@/db/agent", () => ({
  getAgentByExternalIdWithPermissionCheck: mock(async () => null),
}))

mock.module("@/db/chatTrace", () => ({
  insertChatTrace: mock(async () => {}),
}))

mock.module("@/utils/parseAttachment", () => ({
  parseAttachmentMetadata: () => [],
}))

mock.module("@/api/chat/reasoning-steps", () => ({
  emitReasoningEvent: mock(async () => {}),
  ReasoningSteps: {
    agentStopped: (s: string) => ({ type: s, stopReason: s }),
    synthesisCompleted: () => ({ type: "synthesis_completed" }),
  },
}))

mock.module("@/api/chat/pi-mono/adapter", () => ({
  createInitialXyneState: () => ({}),
  registerSession: mock(() => {}),
  unregisterSession: mock(() => {}),
}))

mock.module("@/api/chat/pi-mono/attachments", () => ({
  processAttachments: mock(async () => ({ fragments: [], summary: "" })),
  getImagesForAgent: mock(async () => []),
}))

mock.module("@/api/chat/pi-mono/citation-state", () => ({
  CITATION_ENTRY_TYPE: "citation",
  buildCitationDelta: () => ({}),
  restoreCitationState: mock(() => {}),
}))

mock.module("@/api/chat/pi-mono/pi-mono-extension", () => ({
  setExtensionState: mock(() => {}),
  clearExtensionState: mock(() => {}),
  default: mock(() => {}),
}))

mock.module("@/api/chat/pi-mono/prompts/xyne-prompts", () => ({
  buildPiMonoSystemPrompt: () => "system-prompt",
}))


mock.module("@/api/chat/utils", () => ({
  extractFileIdsFromMessage: mock(async () => ({
    totalValidFileIdsFromLinkCount: 0,
    fileIds: [],
    threadIds: [],
  })),
  isMessageWithContext: () => false,
  safeDecodeURIComponent: (s: string) => s,
}))

mock.module("@/api/chat/pi-mono/tools/tool-utils", () => ({
  checkAndYieldCitationsForAgent: mock(async function* () {}),
}))

mock.module("@/api/chat/pi-mono/tools", () => ({
  getAvailableTools: mock(async () => []),
}))

mock.module("@/api/chat/pi-mono/helpers", () => ({
  bootstrapChat: mock(async () => ({
    chat: { externalId: "chat-ext-1", agentId: null, id: 10 },
    attachmentError: undefined,
    userMessage: { externalId: "msg-ext-1" },
  })),
  persistAssistantMessage: mock(async () => ({
    assistantMessageId: "assistant-msg-1",
    msg: { id: 20 },
  })),
}))

mock.module("@mariozechner/pi-coding-agent", () => ({
  SessionManager: {
    open: () => ({}),
    inMemory: () => ({}),
  },
  SettingsManager: {
    inMemory: () => ({}),
  },
}))

let capturedCreateRAGAgentConfig: any = null
const fakeAgent = {
  getSession: () => ({
    sessionManager: {
      getSessionId: () => "sess-id",
      getEntries: () => [],
      appendCustomEntry: mock(() => {}),
    },
  }),
  run: async function* () {
    // no events
  },
  stop: mock(async () => {}),
  dispose: mock(() => {}),
}

mock.module("@/api/chat/pi-mono/core", () => ({
  createRAGAgent: mock(async (config: any) => {
    capturedCreateRAGAgentConfig = config
    return fakeAgent
  }),
}))

mock.module("hono/streaming", () => ({
  streamSSE: (_c: any, cb: (stream: any) => Promise<void>) => {
    const stream = {
      closed: false,
      writeSSE: mock(async () => {}),
    }
    return cb(stream)
  },
}))

type AgenticRAGFn = (c: any) => Promise<Response>
let AgenticRAG: AgenticRAGFn

beforeAll(async () => {
  const mod = await import("@/api/chat/pi-mono/agentic")
  AgenticRAG = mod.AgenticRAG
})

function makeContext(body: any) {
  return {
    get: () => ({ sub: "user@example.com", workspaceId: 1 }),
    req: {
      valid: () => body,
      raw: { signal: new AbortController().signal },
      query: () => undefined,
    },
  } as any
}

describe("AgenticRAG model mapping", () => {
  test("sends the configured actual model name to the LLM for a model whose enum differs from its provider name", async () => {
    capturedCreateRAGAgentConfig = null
    const ctx = makeContext({
      message: "hello",
      selectedModelConfig: JSON.stringify({ model: "Claude Sonnet 4.6" }),
    })
    await AgenticRAG(ctx)
    expect(capturedCreateRAGAgentConfig).not.toBeNull()
    // LiteLLM_Claude_Sonnet_4_6 enum is "claude-sonnet-4-6" but its configured actualName is "claude-sonnet-4-5"
    expect(capturedCreateRAGAgentConfig.model).toBe("claude-sonnet-4-5")
  })

  test("maps a Claude Opus model enum to its configured actual name before reaching the LLM", async () => {
    capturedCreateRAGAgentConfig = null
    const ctx = makeContext({
      message: "hello",
      selectedModelConfig: JSON.stringify({ model: "Claude Opus 4.6" }),
    })
    await AgenticRAG(ctx)
    expect(capturedCreateRAGAgentConfig).not.toBeNull()
    // LiteLLM_Claude_Opus_4_6 enum is "claude-opus-4-6" but its configured actualName is "claude-opus-4-5"
    expect(capturedCreateRAGAgentConfig.model).toBe("claude-opus-4-5")
  })
})
