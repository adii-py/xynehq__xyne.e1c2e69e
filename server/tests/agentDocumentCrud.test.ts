import { beforeEach, describe, expect, mock, test } from "bun:test"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const mockLogger = {
  info: mock(() => {}),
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

let updateRows: Array<Record<string, unknown>> = []
let selectRows: Array<Record<string, unknown>> = []

const mockDb = {
  update() {
    return {
      set() {
        return {
          where() {
            return {
              returning: async () => updateRows,
            }
          },
        }
      },
    }
  },
  select() {
    return {
      from() {
        return {
          where() {
            return {
              limit: async () => selectRows,
            }
          },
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

async function loadDbModule() {
  return import(`../db/agentDocuments.ts?agentDocCrud=${Date.now()}-${Math.random()}`)
}

beforeEach(() => {
  updateRows = []
  selectRows = []
})

describe("agent document CRUD regressions", () => {
  test("updateAgentDocument returns the updated document with parsed citations", async () => {
    updateRows = [
      baseRow({
        reasoning: "added reasoning",
        citations: [
          { docId: "d1", title: "T1", app: "drive", entity: "file-1" },
        ],
      }),
    ]
    const { updateAgentDocument } = await loadDbModule()

    const result = await updateAgentDocument("ext-123", {
      reasoning: "added reasoning",
      citations: [{ docId: "d1", title: "T1", app: "drive", entity: "file-1" }],
    })

    expect(result?.reasoning).toBe("added reasoning")
    expect(result?.citations).toHaveLength(1)
    expect(result?.citations?.[0]?.docId).toBe("d1")
  })

  test("updateAgentDocument returns undefined when no row is updated", async () => {
    updateRows = [] // no matching row -> no returning results
    const { updateAgentDocument } = await loadDbModule()

    const result = await updateAgentDocument("ext-missing", { reasoning: "x" })
    expect(result).toBeUndefined()
  })

  test("deleteAgentDocument returns true when a row is soft-deleted", async () => {
    updateRows = [baseRow({ deletedAt: new Date("2025-02-01T00:00:00.000Z") })]
    const { deleteAgentDocument } = await loadDbModule()

    const result = await deleteAgentDocument("ext-123")
    expect(result).toBe(true)
  })

  test("getAgentDocumentByExternalId returns undefined when not found", async () => {
    selectRows = []
    const { getAgentDocumentByExternalId } = await loadDbModule()

    const result = await getAgentDocumentByExternalId("ext-missing")
    expect(result).toBeUndefined()
  })
})
