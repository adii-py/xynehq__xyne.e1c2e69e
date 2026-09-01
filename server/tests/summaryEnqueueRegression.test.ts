import { describe, expect, test, mock, beforeEach } from "bun:test"
import path from "node:path"

/**
 * Regression tests for the adjacent summary-generation enqueue helpers
 * (individual and whole-resolution) whose behavior is stable and
 * unaffected by the aggregate-summary expiration fix.
 */

type SendRecord = {
  queue: string
  job: unknown
  options: Record<string, unknown>
}

const sent: SendRecord[] = []
const sendMock = mock(async (...args: unknown[]) => {
  sent.push({ queue: args[0] as string, job: args[1], options: args[2] as Record<string, unknown> })
  return "job-xyz789"
})

mock.module(path.resolve("queue/boss.ts"), () => ({
  boss: { send: sendMock },
}))

const { enqueueIndividualSummary, enqueueWholeResolutionSummary } = await import(
  path.resolve("queue/summary-generation.ts")
)

beforeEach(() => {
  sent.length = 0
  sendMock.mockClear()
})

describe("enqueueIndividualSummary (stable behavior)", () => {
  test("enqueues an individual thread summary with a sub-24h expiration", async () => {
    await enqueueIndividualSummary(
      "ticket-7",
      "thread-88",
      "the thread body",
      "author@example.com",
      "thread",
      0,
      3,
    )

    expect(sent).toHaveLength(1)
    const record = sent[0]
    expect(record.queue).toBe("summary-generation")
    expect(record.job).toEqual({
      type: "individual-summary",
      ticketId: "ticket-7",
      itemId: "thread-88",
      itemText: "the thread body",
      authorEmail: "author@example.com",
      summaryType: "thread",
      itemIndex: 0,
      totalItems: 3,
    })
    expect(record.options.retryLimit).toBe(3)
    expect(record.options.retryDelay).toBe(60)
    expect(record.options.expireInHours).toBe(23)
  })

  test("enqueues an individual comment summary with the correct payload", async () => {
    await enqueueIndividualSummary(
      "ticket-7",
      "comment-12",
      "a comment",
      "c@example.com",
      "comment",
      1,
      2,
    )

    expect(sent).toHaveLength(1)
    expect(sent[0].job).toMatchObject({
      type: "individual-summary",
      itemId: "comment-12",
      summaryType: "comment",
    })
    expect(sent[0].options.expireInHours).toBe(23)
  })
})

describe("enqueueWholeResolutionSummary (stable behavior)", () => {
  test("enqueues a whole-resolution summary with a sub-24h expiration", async () => {
    await enqueueWholeResolutionSummary("ticket-21")

    expect(sent).toHaveLength(1)
    const record = sent[0]
    expect(record.queue).toBe("summary-generation")
    expect(record.job).toEqual({
      type: "whole-resolution-summary",
      ticketId: "ticket-21",
    })
    expect(record.options.expireInHours).toBe(23)
    expect(record.options.retryLimit).toBe(3)
    expect(record.options.retryDelay).toBe(60)
  })
})
