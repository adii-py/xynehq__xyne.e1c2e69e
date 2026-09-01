import { describe, expect, test, mock, afterAll } from "bun:test"

process.env.ENCRYPTION_KEY = Buffer.alloc(32, 1).toString("base64")
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY = Buffer.alloc(32, 1).toString("base64")

let injectedErrorCode: string | undefined

const mockPinoLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  fatal: mock(() => {}),
  child: () => mockPinoLogger,
}
mock.module("@/logger", () => ({
  getLogger: () => mockPinoLogger,
  LogMiddleware: () => async (c: any, next: any) => next(),
}))

const userMsg = {
  id: 1,
  externalId: "msg-ext-1",
  chatId: 1,
  chatExternalId: "chat-ext-1",
  messageRole: "user",
  message: "hello",
  email: "test@x.com",
  createdAt: new Date(),
  modelId: "openai",
  errorMessage: null,
  fileIds: [],
  sources: [],
}

mock.module("@/db/client", () => ({
  db: { transaction: async (cb: any) => cb({}) },
}))

mock.module("@/db/user", () => ({
  getUserAndWorkspaceByEmail: async () => ({
    user: { id: 1, email: "test@x.com", externalId: "u1" },
    workspace: { id: 1, externalId: "w1", publicId: null },
  }),
}))

mock.module("@/db/chat", () => ({
  insertChat: async () => ({
    id: 1, externalId: "chat-ext-1", workspaceId: 1, userId: 1,
    title: "t", createdAt: new Date(), updatedAt: new Date(),
  }),
  updateChatByExternalId: async () => ({}),
  updateMessageByExternalId: async () => ({}),
  getChatByExternalId: async () => ({}),
  deleteChatByExternalId: async () => ({}),
  deleteMessagesByChatId: async () => ({}),
  getPublicChats: async () => [],
}))

mock.module("@/db/message", () => ({
  insertMessage: async () => userMsg,
  getChatMessages: async () => [userMsg],
  getMessageByExternalId: async () => userMsg,
  getChatMessagesBefore: async () => [],
  updateMessage: async () => ({}),
}))

mock.module("@/search/vespa", () => ({
  searchVespa: async () => ({}),
}))

mock.module("@/ai/provider", () => ({
  generateTitleUsingQuery: async () => ({ title: "test title", cost: 0 }),
  generateSearchQueryOrAnswerFromConversation: async function* () {
    const err: any = new Error("llm failed")
    if (injectedErrorCode) err.code = injectedErrorCode
    throw err
  },
  jsonParseLLMOutput: (t: string) => ({}),
  baselineRAGJsonStream: () => ({}),
  meetingPromptJsonStream: () => ({}),
  queryRewriter: async () => ({}),
  temporalEventClassification: async () => ({}),
}))

const { MessageApi } = await import("@/api/chat")

async function streamChatSse(): Promise<string> {
  const abort = new AbortController()
  const c: any = {
    get: (k: any) =>
      k === "jwtPayload" ? { sub: "test@x.com", workspaceId: "w1" } : undefined,
    req: {
      valid: () => ({ message: "hello world", chatId: undefined, modelId: "openai" }),
      raw: { signal: abort.signal },
    },
    header: () => {},
    newResponse: (body: any) => body,
  }
  const readable = await MessageApi(c)
  const reader = (readable as any).getReader()
  let out = ""
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    out += new TextDecoder().decode(value)
  }
  return out
}

describe("chat stream error fallback behavior", () => {
  test("an error without a code falls back to the generic message", async () => {
    injectedErrorCode = undefined
    const out = await streamChatSse()
    expect(out).toContain("event: er")
    expect(out).toContain("Something went wrong. Please try again.")
  })

  test("an error with an unrecognized code falls back to the generic message", async () => {
    injectedErrorCode = "some_unhandled_code"
    const out = await streamChatSse()
    expect(out).toContain("event: er")
    expect(out).toContain("Something went wrong. Please try again.")
  })
})

afterAll(() => mock.restore())
