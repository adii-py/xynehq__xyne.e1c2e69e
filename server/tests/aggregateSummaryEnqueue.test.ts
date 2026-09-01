import { describe, expect, test, mock, beforeEach } from "bun:test"
import path from "node:path"

/**
 * Held-out behavioral tests for enqueueAggregateSummary.
 * The function must enqueue an aggregate-summary job with an
 * expiration window strictly less than 24 hours (per the queue
 * contract). These cases expose the expiration-window regression.
 */

type SendRecord = {
  queue: string
  job: unknown
  options: Record<string, unknown>
}

const sent: SendRecord[] = []
const sendMock = mock(async (...args: unknown[]) => {
  sent.push({ queue: args[0] as string, job: args[1], options: args[2] as Record<string, unknown> })
  return "job-abc123"
})

mock.module(path.resolve("queue/boss.ts"), () => ({
  boss: { send: sendMock },
}))

const { enqueueAggregateSummary } = await import(path.resolve("queue/summary-generation.ts"))

beforeEach(() => {
  sent.length = 0
  sendMock.mockClear()
})

describe("enqueueAggregateSummary", () => {
  test("enqueues an aggregate comment summary with a sub-24h expiration window", async () => {
    await enqueueAggregateSummary("ticket-1", "comment")

    expect(sent).toHaveLength(1)
    const record = sent[0]
    expect(record.queue).toBe("summary-generation")
    expect(record.job).toEqual({
      type: "aggregate-summary",
      ticketId: "ticket-1",
      summaryType: "comment",
    })
    expect(record.options.retryLimit).toBe(3)
    expect(record.options.retryDelay).toBe(60)
    // The queue contract requires the job to expire in strictly less than 24 hours.
    expect(record.options.expireInHours).toBe(23)
  })

  test("edge case: expiration window is strictly within the 24-hour bound", async () => {
    await enqueueAggregateSummary("ticket-42", "thread")

    const options = sent[0].options
    expect(typeof options.expireInHours).toBe("number")
    expect(options.expireInHours).toBeLessThan(24)
    expect(options.expireInHours).toBeGreaterThan(0)
  })
})
