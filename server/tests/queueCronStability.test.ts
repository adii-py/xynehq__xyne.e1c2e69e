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

const createQueueCalls = (): string[] =>
  (queue.boss.createQueue.mock.calls as unknown[][]).map((call) => call[0] as string)

const workCalls = (): string[] =>
  (queue.boss.work.mock.calls as unknown[][]).map((call) => call[0] as string)

beforeEach(() => {
  queue.boss.schedule.mockClear()
  queue.boss.createQueue.mockClear()
  queue.boss.work.mockClear()
})

describe("queue cron configuration", () => {
  test("service account connectors publish their sync cronjobs", async () => {
    await queue.setupServiceAccountCronjobs()

    const calls = scheduleCalls()
    expect(calls).toHaveLength(2)
    expect(calls[0].queueName).toBe(queue.SyncServiceAccountSaaSQueue)
    expect(calls[0].cron).toBe("*/10 * * * *")
    expect(calls[1].queueName).toBe(queue.SyncGoogleWorkspace)
    expect(calls[1].cron).toBe("0 */6 * * *")
    for (const call of calls) {
      expect(call.options.retryLimit).toBe(0)
    }
  })

  test("initialising the queue creates every queue and registers workers", async () => {
    await queue.init()

    const created = createQueueCalls()
    expect(created).toEqual(
      expect.arrayContaining([
        queue.SaaSQueue,
        queue.SyncOAuthSaaSQueue,
        queue.SyncServiceAccountSaaSQueue,
        queue.SyncGoogleWorkspace,
        queue.CheckDownloadsFolderQueue,
      ]),
    )

    const workers = workCalls()
    expect(workers).toEqual(
      expect.arrayContaining([
        queue.SaaSQueue,
        queue.SyncOAuthSaaSQueue,
        queue.SyncServiceAccountSaaSQueue,
        queue.SyncGoogleWorkspace,
        queue.CheckDownloadsFolderQueue,
      ]),
    )

    const scheduled = scheduleCalls()
    const oauthSync = scheduled.find((c) => c.queueName === queue.SyncOAuthSaaSQueue)
    const downloads = scheduled.find(
      (c) => c.queueName === queue.CheckDownloadsFolderQueue,
    )
    expect(oauthSync?.cron).toBe("*/10 * * * *")
    expect(oauthSync?.options.retryLimit).toBe(0)
    expect(downloads?.cron).toBe("0 0 */7 * *")
    expect(downloads?.options.retryLimit).toBe(0)
  })
})
