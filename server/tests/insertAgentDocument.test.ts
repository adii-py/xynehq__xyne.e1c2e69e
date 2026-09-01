import { beforeEach, describe, expect, mock, test } from "bun:test"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const mockInfo = mock(() => {})
const mockLogger = {
  info: mockInfo,
  error: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child() {
    return mockLogger
  },
}

mock.module("@/logger", () => ({
  getLoggerWithChild: () => () => mockLogger,
  Subsystem: { Db: "Db" },
}))

let returningRows: Array<Record<string, unknown>> = []

const mockDb = {
  insert() {
    return {
      values() {
        return {
          returning: async () => returningRows,
        }
      },
    }
  },
}

mock.module("@/db/client", () => ({
  db: mockDb,
}))

const baseRow = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  externalId: "ext-123",
  chatId: 10,
  messageId: 20,
  agentId: "agent-abc",
  agentName: "Research Agent",
  content: "synthetic document body",
  reasoning: null,
  citations: [],
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  deletedAt: null,
  ...overrides,
})

async function loadInsertAgentDocument() {
  const mod = await import(
    `../db/agentDocuments.ts?insertAgentDoc=${Date.now()}-${Math.random()}`
  )
  return mod.insertAgentDocument
}

beforeEach(() => {
  mockInfo.mockClear()
  returningRows = []
})

describe("insertAgentDocument", () => {
  test("logs the correct chatId and agentId on the document", async () => {
    returningRows = [baseRow()]
    const insertAgentDocument = await loadInsertAgentDocument()

    await insertAgentDocument({
      chatId: 999,
      messageId: 20,
      agentId: "agent-delegated",
      agentName: "Research Agent",
      content: "synthetic document body",
      citations: [],
    })

    expect(mockInfo).toHaveBeenCalled()
    const infoCall = mockInfo.mock.calls[0]
    const payload = infoCall?.[0] as Record<string, unknown>
    const message = infoCall?.[1]

    expect(message).toBe("Agent document inserted successfully")
    // chatId in the log must be the document's chatId, not the agentId
    expect(payload.chatId).toBe(999)
    expect(payload.agentId).toBe("agent-delegated")
  })

  test("returns the first row from the insert result", async () => {
    // Simulate an unexpected multi-row insert result to assert which row wins
    returningRows = [baseRow({ externalId: "first-row" }), baseRow({ externalId: "second-row" })]
    const insertAgentDocument = await loadInsertAgentDocument()

    const result = await insertAgentDocument({
      chatId: 10,
      agentId: "agent-abc",
      agentName: "Research Agent",
      content: "synthetic document body",
      citations: [],
    })

    expect(result.externalId).toBe("first-row")
  })
})
