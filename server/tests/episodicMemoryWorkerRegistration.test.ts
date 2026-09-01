import { describe, expect, test, mock, beforeEach } from "bun:test"

type EpisodicMemoryMessage = { role: string; content: string }

/** boss.work invocations: [queueName, options, handler]. */
const workInvocations: Array<[string, unknown, unknown]> = []

mock.module("@/queue", () => ({
  boss: {
    work: mock((queue: string, options: unknown, handler: unknown) => {
      workInvocations.push([queue, options, handler])
    }),
  },
}))

mock.module("@/services/episodicMemoryExtractor", () => ({
  extractEpisodicMemories: mock(async (params: any) => {
    return { extracted: 0, indexed: 0, skippedReason: "messages_too_few" }
  }),
}))

import { startEpisodicMemoryWorker } from "../workers/episodic-memory-worker"
import { EPISODIC_MEMORY_QUEUE_NAME } from "../queue/episodic-memory-extraction"

describe("episodic memory worker registration", () => {
  beforeEach(() => {
    workInvocations.length = 0
  })

  test("registers for the episodic memory queue", async () => {
    await startEpisodicMemoryWorker()

    expect(workInvocations).toHaveLength(1)
    expect(workInvocations[0][0]).toBe(EPISODIC_MEMORY_QUEUE_NAME)
  })

  test("registers with a batch size of three jobs", async () => {
    await startEpisodicMemoryWorker()

    expect(workInvocations[0][1]).toEqual({ batchSize: 3 })
  })

  test("provides a handler that resolves after processing a batch", async () => {
    await startEpisodicMemoryWorker()
    const handler = workInvocations[0][2] as (jobs: any[]) => Promise<void>

    const single: EpisodicMemoryMessage[] = [
      { role: "user", content: "first" },
      { role: "assistant", content: "second" },
    ]
    await expect(
      handler([
        {
          id: "job-1",
          data: { chatId: "c", email: "a@b.c", workspaceId: "w", messagesToProcess: single },
        },
      ]),
    ).resolves.toBeUndefined()
  })
})
