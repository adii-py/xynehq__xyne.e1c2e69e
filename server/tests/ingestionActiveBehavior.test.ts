import { describe, expect, test } from "bun:test"
import { getActiveIngestionForUser } from "../db/ingestion"
import { ingestions, type SelectIngestion } from "../db/schema/ingestions"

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

const makeIngestion = (overrides: Partial<SelectIngestion> = {}): SelectIngestion =>
  ({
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
  }) as SelectIngestion

// Builds a mock drizzle transaction/client that records how the query is composed.
// getActiveIngestionForUser chains select().from().where() then (optionally) orderBy() then limit(1).
function createQueryTrx(rows: SelectIngestion[]) {
  const calls = {
    fromTable: undefined as string | undefined,
    orderByCalled: false,
    limitValue: undefined as number | undefined,
    whereCalled: false,
  }

  const trx = {
    select() {
      return {
        from(table: unknown) {
          calls.fromTable = getTableName(table)
          return {
            where() {
              calls.whereCalled = true
              return {
                orderBy() {
                  calls.orderByCalled = true
                  return this
                },
                limit(n: number) {
                  calls.limitValue = n
                  return Promise.resolve(rows)
                },
              }
            },
          }
        },
      }
    },
  }

  return { trx: trx as any, calls }
}

describe("getActiveIngestionForUser", () => {
  test("returns an active ingestion for the user/connector without imposing ordering", async () => {
    const active = makeIngestion()
    const { trx, calls } = createQueryTrx([active])

    const result = await getActiveIngestionForUser(trx, active.userId, active.connectorId)

    expect(calls.fromTable).toBe("ingestions")
    expect(calls.whereCalled).toBe(true)
    expect(calls.orderByCalled).toBe(false)
    expect(calls.limitValue).toBe(1)
    expect(result).toEqual(active)
  })

  test("returns null when there is no active ingestion and builds the query without ordering", async () => {
    const { trx, calls } = createQueryTrx([])

    const result = await getActiveIngestionForUser(trx, 42, 99)

    expect(result).toBeNull()
    expect(calls.fromTable).toBe("ingestions")
    expect(calls.whereCalled).toBe(true)
    expect(calls.orderByCalled).toBe(false)
    expect(calls.limitValue).toBe(1)
  })
})
