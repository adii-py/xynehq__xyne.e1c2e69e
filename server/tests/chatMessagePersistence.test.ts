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

let capturedConversationMessages: any[] = []
let providerAnswer = '{"answer":"A concise test answer."}'
mock.module("@/ai/provider", () => ({
  async *generateSearchQueryOrAnswerFromConversation(_message, _ctx, opts: any) {
    capturedConversationMessages = opts.messages
    yield { text: providerAnswer }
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

let chatConversation: any[] = []
const insertedMessages: any[] = []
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
  getMessageByExternalId: async () => null,
  getChatMessagesBefore: async () => [],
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

const { MessageApi } = await import("@/api/chat")

function makeContext(body: any) {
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

const baseMessage = (over: any): any => ({
  id: 1,
  chatId: 10,
  userId: 1,
  externalId: "ext-1",
  workspaceExternalId: "wext",
  chatExternalId: "chat-ext",
  message: "",
  messageRole: "user",
  thinking: "",
  errorMessage: null,
  createdAt: new Date("2024-12-31T00:00:00Z"),
  ...over,
})

function runMessage() {
  return MessageApi(
    makeContext({
      message: "Follow-up",
      chatId: "chat-ext",
      modelId: "m",
      stringifiedfileIds: "",
      isReasoningEnabled: "false",
    }).ctx,
  )
}

describe("message persistence regression", () => {
  test("valid non-empty assistant content is preserved in the LLM context", async () => {
    capturedConversationMessages = []
    chatConversation = [
      baseMessage({ externalId: "user-a", message: "First question?", messageRole: "user" }),
      baseMessage({
        externalId: "assistant-full",
        message: "A real, non-empty assistant answer",
        messageRole: "assistant",
      }),
    ]
    await runMessage()
    await new Promise((r) => setTimeout(r, 150))
    expect(
      capturedConversationMessages.some(
        (m) =>
          m.role === "assistant" &&
          m.content[0]?.text === "A real, non-empty assistant answer",
      ),
    ).toBe(true)
  })

  test("normal answer flow persists the assistant message with the produced content", async () => {
    insertedMessages.length = 0
    providerAnswer = '{"answer":"The weather is sunny."}'
    chatConversation = [baseMessage({ externalId: "user-a", message: "Is it sunny?", messageRole: "user" })]
    await runMessage()
    await new Promise((r) => setTimeout(r, 150))
    const persisted = insertedMessages.find(
      (m) => m.messageRole === "assistant",
    )
    expect(persisted).toBeDefined()
    expect(persisted.message).toContain("The weather is sunny.")
  })
})
