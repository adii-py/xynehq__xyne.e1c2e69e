import { describe, expect, mock, test } from "bun:test"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

// Each db.select().from().where() call shifts off the next configured result
// array.
let pendingResults: Array<Array<any>> = []

mock.module("@/db/client", () => ({
  db: {
    select() {
      return {
        from() {
          return {
            where: async () => pendingResults.shift() ?? [],
          }
        },
      }
    },
  },
}))

async function loadExport<T>(name: string, nonce: string): Promise<T> {
  const module = await import(`../db/summaries.ts?summaryRegression=${nonce}`)
  return module[name] as T
}

describe("getCompletedCount", () => {
  test("counts completed summaries and reports total items", async () => {
    pendingResults = [
      [
        { processingStatus: "completed", totalItems: 3 },
        { processingStatus: "completed", totalItems: 3 },
        { processingStatus: "pending", totalItems: 3 },
      ],
    ]
    const getCompletedCount =
      await loadExport<typeof import("../db/summaries").getCompletedCount>(
        "getCompletedCount",
        `count-${Date.now()}-${Math.random()}`,
      )

    const result = await getCompletedCount("ticket-a", "thread")

    expect(result).toEqual({ completed: 2, total: 3 })
  })

  test("reports zero completed when no rows match", async () => {
    pendingResults = []
    const getCompletedCount =
      await loadExport<typeof import("../db/summaries").getCompletedCount>(
        "getCompletedCount",
        `count-empty-${Date.now()}-${Math.random()}`,
      )

    const result = await getCompletedCount("ticket-missing", "comment")

    expect(result).toEqual({ completed: 0, total: 0 })
  })
})

describe("getAggregateSummary", () => {
  test("returns the aggregate row for a ticket and summary type", async () => {
    const row = {
      id: 7,
      ticketId: "ticket-b",
      summaryType: "comment",
      finalSummary: "aggregated text",
      processingStatus: "completed",
    }
    pendingResults = [[row]]
    const getAggregateSummary =
      await loadExport<typeof import("../db/summaries").getAggregateSummary>(
        "getAggregateSummary",
        `agg-${Date.now()}-${Math.random()}`,
      )

    const result = await getAggregateSummary("ticket-b", "comment")

    expect(result).toEqual(row)
  })

  test("returns null when no aggregate exists for the ticket", async () => {
    pendingResults = []
    const getAggregateSummary =
      await loadExport<typeof import("../db/summaries").getAggregateSummary>(
        "getAggregateSummary",
        `agg-null-${Date.now()}-${Math.random()}`,
      )

    const result = await getAggregateSummary("ticket-unknown", "thread")

    expect(result).toBeNull()
  })
})
