import { describe, expect, test, mock } from "bun:test"

process.env.ENCRYPTION_KEY = "test-key"
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY = "test-sa-key"

const mockLogger = {
  info: mock(() => {}),
  error: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockLogger,
}
mock.module("@/logger", () => ({ getLogger: () => mockLogger }))

const makeSpan = (): any => {
  const span: any = {
    setAttribute: mock(() => {}),
    addEvent: mock(() => {}),
    end: mock(() => {}),
    startSpan: () => makeSpan(),
  }
  return span
}
mock.module("@/tracer", () => ({
  getTracer: () => ({ startSpan: () => makeSpan(), serializeToJson: () => ({}) }),
}))

const mockConfig = {
  JwtPayloadKey: "jwtPayload",
  chatHistoryPageSize: 50,
  maxDefaultSummary: 10,
  chatPageSize: 50,
  defaultBestModel: "claude-3-7-sonnet",
  defaultFastModel: "claude-3-5-haiku",
  isReasoning: false,
  fastModelReasoning: false,
  StartThinkingToken: " thinking",
  EndThinkingToken: " response",
}
mock.module("@/config", () => ({ ...mockConfig, default: mockConfig }))

// Capture the conversation messages handed to the LLM context builder.
let capturedConversationMessages: any[] = []
mock.module("@/ai/provider", () => ({
  async *generateSearchQueryOrAnswerFromConversation(_message, _ctx, opts: any) {
    capturedConversationMessages = opts.messages
    yield { text: '{"answer":"A concise test answer."}' }
  },
  generateTitleUsingQuery: async () => ({ title: "t", cost: 0 }),
  jsonParseLLMOutput: (buf: string) => {
    try {
      return JSON.parse(buf)
    } catch {
      return undefined
    }
  },
  queryRewriter: async () => {},
  baselineRAGJsonStream: async function* () {},
  temporalPromptJsonStream: async function* () {},
  mailPromptJsonStream: async function* () {},
}))

mock.module("@/search/vespa", () => ({
  searchVespa: async () => ({}),
  searchVespaInFiles: async () => ({}),
  getItems: async () => ({}),
  SearchModes: {},
}))

const fakeDb = { transaction: async (cb: any) => cb({}) }
mock.module("@/db/client", () => ({ db: fakeDb }))

mock.module("@/db/user", () => ({
  getUserAndWorkspaceByEmail: async () => ({
    user: { id: 1, email: "u@e.com", name: "U", workspaceId: 1, externalId: "wext" },
    workspace: { id: 1, externalId: "wext", name: "W", domain: "d.com" },
  }),
}))

// conversation seeded for the message-create path
let chatConversation: any[] = []
const insertedMessages: any[] = []
let retriedMessage: any = null
mock.module("@/db/message", () => ({
  getChatMessages: async () => chatConversation,
  insertMessage: async (_db: any, payload: any) => {
    insertedMessages.push(payload)
    return {
      id: 100 + insertedMessages.length,
      externalId: "assistant-ext-" + insertedMessages.length,
      ...payload,
    }
  },
  updateMessage: async () => {},
  getMessageByExternalId: async () => retriedMessage,
  getChatMessagesBefore: async () => chatConversation,
}))

mock.module("@/db/chat", () => ({
  updateChatByExternalId: async () => ({ id: 10, externalId: "chat-ext" }),
  insertChat: async () => ({ id: 10, externalId: "chat-ext" }),
  deleteChatByExternalId: async () => {},
  deleteMessagesByChatId: async () => {},
  getChatByExternalId: async () => null,
  getPublicChats: async () => [],
  updateMessageByExternalId: async () => {},
}))

mock.module("@/db/chatTrace", () => ({
  insertChatTrace: async () => {},
  updateChatTrace: async () => {},
  getChatTraceByExternalId: async () => null,
  deleteChatTracesByChatExternalId: async () => {},
}))
mock.module("@/db/personalization", () => ({
  getUserPersonalizationByEmail: async () => null,
  getUserPersonalizationAlpha: async () => null,
}))
mock.module("@/db/schema", () => ({
  selectPublicChatSchema: { parse: (x: any) => x },
  selectPublicMessagesSchema: { parse: (x: any) => x },
}))

const { MessageApi, MessageRetryApi } = await import("@/api/chat")

function makeContext(body: any, getResult?: any) {
  const controller = new AbortController()
  const ctx: any = {
    req: {
      raw: { signal: controller.signal },
      valid: () => body,
    },
    get: (key: string) => {
      if (key === "jwtPayload")
        return { sub: "u@e.com", workspaceId: "ws1" }
      return undefined
    },
    header: mock(() => {}),
    newResponse: (b: any) => ({ body: b }),
  }
  return { ctx, controller }
}

const emptyAssistant = (): any => ({
  id: 2,
  chatId: 10,
  userId: 1,
  externalId: "assistant-empty-ext",
  workspaceExternalId: "wext",
  chatExternalId: "chat-ext",
  message: "",
  messageRole: "assistant",
  thinking: "",
  errorMessage: null,
  createdAt: new Date("2025-01-01T00:00:00Z"),
})
const normalUser = (): any => ({
  id: 1,
  chatId: 10,
  userId: 1,
  externalId: "user-a-ext",
  workspaceExternalId: "wext",
  chatExternalId: "chat-ext",
  message: "What is the weather?",
  messageRole: "user",
  thinking: "",
  errorMessage: null,
  createdAt: new Date("2024-12-31T00:00:00Z"),
})

describe("reasoning-stop conversation context", () => {
  test("message-create excludes empty assistant messages from LLM context", async () => {
    capturedConversationMessages = []
    chatConversation = [normalUser(), emptyAssistant()]
    const { ctx } = makeContext({
      message: "A follow-up question",
      chatId: "chat-ext",
      modelId: "m",
      stringifiedfileIds: "",
      isReasoningEnabled: "false",
    })
    await MessageApi(ctx)
    await new Promise((r) => setTimeout(r, 150))
    // non-empty user message preserved
    expect(
      capturedConversationMessages.some(
        (m) => m.content && m.content[0]?.text === "What is the weather?",
      ),
    ).toBe(true)
    // no empty assistant message in the context
    expect(
      capturedConversationMessages.some(
        (m) => m.role === "assistant" && m.content[0]?.text === "",
      ),
    ).toBe(false)
  })

  test("message-retry excludes empty assistant messages from LLM context", async () => {
    capturedConversationMessages = []
    chatConversation = [normalUser(), emptyAssistant()]
    retriedMessage = {
      id: 3,
      chatId: 10,
      userId: 1,
      externalId: "retry-user-ext",
      workspaceExternalId: "wext",
      chatExternalId: "chat-ext",
      message: "Retry me",
      messageRole: "user",
      thinking: "",
      errorMessage: null,
      fileIds: [],
      createdAt: new Date("2025-01-02T00:00:00Z"),
      modelId: "m",
    }
    const { ctx } = makeContext({
      messageId: "retry-user-ext",
      isReasoningEnabled: "false",
    })
    await MessageRetryApi(ctx)
    await new Promise((r) => setTimeout(r, 200))
    expect(
      capturedConversationMessages.some(
        (m) => m.content && m.content[0]?.text === "What is the weather?",
      ),
    ).toBe(true)
    expect(
      capturedConversationMessages.some(
        (m) => m.role === "assistant" && m.content[0]?.text === "",
      ),
    ).toBe(false)
  })
})
