import { describe, expect, test } from "bun:test"
import { createMessageTrxMock, makeMessage } from "./helpers/compactionMock"

// Working memory window is read from config at module load time.
process.env.WORKING_MEMORY_MESSAGES = "3"

describe("getChatMessagesUntilCompaction (post-compaction working memory)", () => {
  async function loadModule() {
    const mod = await import(
      `../db/message?compaction=${Date.now()}-${Math.random()}`
    )
    return mod
  }

  test("returns the oldest N messages after the last compaction boundary (not the newest)", async () => {
    const { getChatMessagesUntilCompaction } = await loadModule()
    const cutoff = new Date("2025-01-01T00:00:00.000Z")
    const after = [
      makeMessage("m0", new Date("2025-01-01T00:00:01.000Z")),
      makeMessage("m1", new Date("2025-01-01T00:00:02.000Z")),
      makeMessage("m2", new Date("2025-01-01T00:00:03.000Z")),
      makeMessage("m3", new Date("2025-01-01T00:00:04.000Z")),
      makeMessage("m4", new Date("2025-01-01T00:00:05.000Z")),
    ]
    const trx = createMessageTrxMock({
      summaries: [{ createdAt: cutoff }],
      messages: after,
    })

    const result = await getChatMessagesUntilCompaction(
      trx as any,
      "chat-1",
      "user@example.com",
    )

    expect(result.map((m) => m.externalId)).toEqual(["m0", "m1", "m2"])
  })

  test("keeps only the oldest N messages when exactly one more than the limit exists after the boundary", async () => {
    const { getChatMessagesUntilCompaction } = await loadModule()
    const cutoff = new Date("2025-02-01T00:00:00.000Z")
    const after = [
      makeMessage("a0", new Date("2025-02-01T00:00:01.000Z")),
      makeMessage("a1", new Date("2025-02-01T00:00:02.000Z")),
      makeMessage("a2", new Date("2025-02-01T00:00:03.000Z")),
      makeMessage("a3", new Date("2025-02-01T00:00:04.000Z")),
    ]
    const trx = createMessageTrxMock({
      summaries: [{ createdAt: cutoff }],
      messages: after,
    })

    const result = await getChatMessagesUntilCompaction(
      trx as any,
      "chat-1",
      "user@example.com",
    )

    expect(result.map((m) => m.externalId)).toEqual(["a0", "a1", "a2"])
  })
})
