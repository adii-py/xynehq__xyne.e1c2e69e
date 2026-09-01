import { describe, expect, test, mock, beforeEach } from "bun:test"

class MockBoss {
  schedule = mock(async (_name: string, _cron: string, _data: unknown, _opts: unknown) => "scheduled-id")
  send = mock(async (_name: string, _data: unknown, _opts: unknown) => "job-id")
  work = mock(async (_queue: string, _handler: unknown) => {})
  start = mock(async () => {})
  createQueue = mock(async () => {})
  on = mock(() => {})
  clearStorage = mock(async () => {})
}

mock.module("pg-boss", () => ({ default: MockBoss }))

const queue = await import("@/queue")
const config = await import("@/config")

type ScheduleCall = {
  queueName: string
  cron: string
  options: Record<string, unknown>
}

const scheduleCalls = (): ScheduleCall[] =>
  (queue.boss.schedule.mock.calls as unknown[][]).map((call) => ({
    queueName: call[0] as string,
    cron: call[1] as string,
    options: (call[3] ?? {}) as Record<string, unknown>,
  }))

const assertAllExpiring = (calls: { options: Record<string, unknown> }[]) => {
  expect(calls.length).toBeGreaterThan(0)
  for (const call of calls) {
    const expiry = call.options.expireInHours
    expect(expiry).toBeDefined()
    expect(expiry).toBe(config.default.JobExpiryHours)
  }
}

beforeEach(() => {
  queue.boss.schedule.mockClear()
  queue.boss.send.mockClear()
})

describe("jobs carry an expiry window", () => {
  test("service account cronjobs are scheduled with JobExpiryHours", async () => {
    await queue.setupServiceAccountCronjobs()
    assertAllExpiring(scheduleCalls())
  })

  test("recurring worker cronjobs are scheduled with JobExpiryHours", async () => {
    await queue.init()

    const recurring = scheduleCalls().filter((c) =>
      [queue.SyncOAuthSaaSQueue, queue.CheckDownloadsFolderQueue].includes(
        c.queueName,
      ),
    )
    expect(recurring.length).toBeGreaterThanOrEqual(2)
    assertAllExpiring(recurring)
  })

  test("jobs that disable retries still receive an expiry", async () => {
    await queue.init()

    const noRetry = scheduleCalls().filter((c) => c.options.retryLimit === 0)
    expect(noRetry.length).toBeGreaterThanOrEqual(2)
    assertAllExpiring(noRetry)
  })
})
