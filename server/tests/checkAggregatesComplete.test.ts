import { describe, expect, mock, test } from "bun:test"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

// Each aggregate query (thread first, then comment) shifts off the next
// configured result array, mirroring the order checkAggregatesComplete queries.
let pendingResults: Array<Array<{ processingStatus: string }>> = []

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

async function loadCheckAggregatesComplete() {
  const module = await import(
    `../db/summaries.ts?checkAggregates=${Date.now()}-${Math.random()}`
  )
  return module.checkAggregatesComplete as (
    ticketId: string,
    hasThreads: boolean,
    hasComments: boolean,
  ) => Promise<{
    threadComplete: boolean
    commentComplete: boolean
    readyForWholeResolution: boolean
  }>
}

const completed = { processingStatus: "completed" }
const pending = { processingStatus: "pending" }
const failed = { processingStatus: "failed" }

describe("checkAggregatesComplete", () => {
  test("reports ready when both thread and comment aggregates are completed", async () => {
    pendingResults = [[completed], [completed]]
    const checkAggregatesComplete = await loadCheckAggregatesComplete()

    const result = await checkAggregatesComplete("ticket-1", true, true)

    expect(result).toEqual({
      threadComplete: true,
      commentComplete: true,
      readyForWholeResolution: true,
    })
  })

  test("is not ready when the comment aggregate is still pending", async () => {
    pendingResults = [[completed], [pending]]
    const checkAggregatesComplete = await loadCheckAggregatesComplete()

    const result = await checkAggregatesComplete("ticket-2", true, true)

    expect(result).toEqual({
      threadComplete: true,
      commentComplete: false,
      readyForWholeResolution: false,
    })
  })

  test("treats a failed comment aggregate as not ready", async () => {
    pendingResults = [[completed], [failed]]
    const checkAggregatesComplete = await loadCheckAggregatesComplete()

    const result = await checkAggregatesComplete("ticket-3", true, true)

    expect(result.threadComplete).toBe(true)
    expect(result.commentComplete).toBe(false)
    expect(result.readyForWholeResolution).toBe(false)
  })
})
