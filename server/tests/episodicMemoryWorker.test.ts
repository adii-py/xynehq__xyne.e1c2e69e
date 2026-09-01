import { describe, expect, test, mock, beforeEach } from "bun:test"

type EpisodicMemoryMessage = { role: string; content: string }

/** boss.work handler captured when startEpisodicMemoryWorker registers. */
let batchHandler: ((jobs: Array<{ id: string; data: any }>) => Promise<void>) | undefined

/** Every extractEpisodicMemories call, in order. */
const extractionCalls: Array<{
  chatId: string
  email: string
  workspaceId: string
  messagesToProcess: EpisodicMemoryMessage[]
}> = []

/** chatIds whose extraction should simulate a failure. */
let failingChatIds = new Set<string>()

mock.module("@/queue", () => ({
  boss: {
    work: mock((_queue: string, _options: unknown, handler: (jobs: any[]) => Promise<void>) => {
      batchHandler = handler
    }),
  },
}))

mock.module("@/services/episodicMemoryExtractor", () => ({
  extractEpisodicMemories: mock(async (params: any) => {
    extractionCalls.push(params)
    if (failingChatIds.has(params.chatId)) {
      throw new Error("simulated LLM failure")
    }
    return { extracted: 1, indexed: 1 }
  }),
}))

import { startEpisodicMemoryWorker } from "../workers/episodic-memory-worker"

describe("episodic memory worker", () => {
  beforeEach(() => {
    extractionCalls.length = 0
    failingChatIds.clear()
  })

  test("passes every archived message to the extractor", async () => {
    await startEpisodicMemoryWorker()
    expect(batchHandler).toBeDefined()

    const messages: EpisodicMemoryMessage[] = [
      { role: "user", content: "A user question" },
      { role: "assistant", content: "An assistant response" },
      { role: "user", content: "A follow-up question" },
    ]
    await batchHandler!([
      {
        id: "job-1",
        data: { chatId: "chat-1", email: "a@b.c", workspaceId: "ws-1", messagesToProcess: messages },
      },
    ])

    expect(extractionCalls).toHaveLength(1)
    expect(extractionCalls[0].chatId).toBe("chat-1")
    expect(extractionCalls[0].messagesToProcess).toHaveLength(3)
    expect(extractionCalls[0].messagesToProcess).toEqual(messages)
  })

  test("edge: a single-message job still hands all messages to the extractor", async () => {
    await startEpisodicMemoryWorker()

    const single: EpisodicMemoryMessage[] = [{ role: "user", content: "Only one message" }]
    await batchHandler!([
      {
        id: "job-2",
        data: { chatId: "chat-2", email: "a@b.c", workspaceId: "ws-2", messagesToProcess: single },
      },
    ])

    expect(extractionCalls).toHaveLength(1)
    expect(extractionCalls[0].messagesToProcess).toHaveLength(1)
    expect(extractionCalls[0].messagesToProcess).toEqual(single)
  })

  test("error: one failing job does not break the batch or block the other jobs", async () => {
    await startEpisodicMemoryWorker()
    failingChatIds.add("chat-bad")

    const jobs = [
      {
        id: "job-bad",
        data: {
          chatId: "chat-bad",
          email: "a@b.c",
          workspaceId: "ws-3",
          messagesToProcess: [
            { role: "user", content: "m1" },
            { role: "assistant", content: "m2" },
          ],
        },
      },
      {
        id: "job-ok",
        data: {
          chatId: "chat-ok",
          email: "a@b.c",
          workspaceId: "ws-3",
          messagesToProcess: [
            { role: "user", content: "n1" },
            { role: "assistant", content: "n2" },
          ],
        },
      },
    ]

    // The batch handler must resolve even though one job's extraction throws.
    await expect(batchHandler!(jobs)).resolves.toBeUndefined()

    // Both jobs were still dispatched to the extractor.
    expect(extractionCalls.map((c) => c.chatId)).toEqual(["chat-bad", "chat-ok"])
  })
})
