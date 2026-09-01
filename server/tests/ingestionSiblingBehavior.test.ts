import { describe, expect, test } from "bun:test"
import {
  createIngestion,
  getIngestionById,
  hasActiveIngestion,
} from "../db/ingestion"
import { ingestions } from "../db/schema/ingestions"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const DRIZZLE_TABLE_NAME = Symbol.for("drizzle:Name")

function getTableName(table: unknown): string | undefined {
  if (!table || typeof table !== "object") {
    return undefined
  }
  return (table as Record<symbol, string | undefined>)[DRIZZLE_TABLE_NAME]
}

const makeIngestion = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  userId: 7,
  connectorId: 3,
  workspaceId: 10,
  status: "in_progress",
  metadata: {},
  errorMessage: null,
  startedAt: null,
  completedAt: null,
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2025-01-01T00:00:00.000Z"),
  ...overrides,
})

describe("hasActiveIngestion", () => {
  test("returns true when the user has an active ingestion count", async () => {
    const trx = {
      select() {
        return {
          from() {
            return {
              where: async () => [{ count: "3" }],
            }
          },
        }
      },
    }

    const result = await hasActiveIngestion(trx as any, 7, 3)
    expect(result).toBe(true)
  })

  test("returns false when the user has no active ingestions", async () => {
    const trx = {
      select() {
        return {
          from() {
            return {
              where: async () => [{ count: "0" }],
            }
          },
        }
      },
    }

    const result = await hasActiveIngestion(trx as any, 7, 3)
    expect(result).toBe(false)
  })
})

describe("getIngestionById", () => {
  test("returns the matching ingestion when it exists", async () => {
    const found = makeIngestion({ id: 5, status: "paused" })
    const trx = {
      select() {
        return {
          from(table: unknown) {
            expect(getTableName(table)).toBe("ingestions")
            return {
              where() {
                return {
                  limit: async () => [found],
                }
              },
            }
          },
        }
      },
    }

    const result = await getIngestionById(trx as any, 5)
    expect(result).toEqual(found)
  })

  test("returns null when no ingestion matches the id", async () => {
    const trx = {
      select() {
        return {
          from() {
            return {
              where() {
                return {
                  limit: async () => [],
                }
              },
            }
          },
        }
      },
    }

    const result = await getIngestionById(trx as any, 999)
    expect(result).toBeNull()
  })
})

describe("createIngestion", () => {
  test("inserts a new ingestion and returns the created record", async () => {
    const created = makeIngestion({ id: 11 })
    let valuesCaptured: Record<string, unknown> | undefined

    const trx = {
      insert(table: unknown) {
        expect(getTableName(table)).toBe("ingestions")
        return {
          values(values: Record<string, unknown>) {
            valuesCaptured = values
            return {
              returning: async () => [created],
            }
          },
        }
      },
    }

    const data = { userId: 7, connectorId: 3, workspaceId: 10 }
    const result = await createIngestion(trx as any, data as any)

    expect(valuesCaptured).toEqual(data)
    expect(result).toEqual(created)
  })
})
