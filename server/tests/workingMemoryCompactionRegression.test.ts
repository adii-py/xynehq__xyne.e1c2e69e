import { describe, expect, test } from "bun:test"
import { createMessageTrxMock, makeMessage } from "./helpers/compactionMock"

// Working memory window is read from config at module load time.
process.env.WORKING_MEMORY_MESSAGES = "3"

describe("getChatMessagesUntilCompaction / getChatMessagesWithAuth stable behavior", () => {
  async function loadModule() {
    const mod = await import(
      `../db/message?compactionRegression=${Date.now()}-${Math.random()}`
    )
    return mod
  }

  test("without any compaction boundary, returns the last N messages as working memory", async () => {
    const { getChatMessagesUntilCompaction } = await loadModule()
    const messages = [
      makeMessage("r0", new Date("2025-03-01T00:00:01.000Z")),
      makeMessage("r1", new Date("2025-03-01T00:00:02.000Z")),
      makeMessage("r2", new Date("2025-03-01T00:00:03.000Z")),
      makeMessage("r3", new Date("2025-03-01T00:00:04.000Z")),
      makeMessage("r4", new Date("2025-03-01T00:00:05.000Z")),
      makeMessage("r5", new Date("2025-03-01T00:00:06.000Z")),
    ]
    const trx = createMessageTrxMock({
      summaries: [],
      messages,
    })

    const result = await getChatMessagesUntilCompaction(
      trx as any,
      "chat-1",
      "user@example.com",
    )

    expect(result.map((m) => m.externalId)).toEqual(["r3", "r4", "r5"])
  })

  test("getChatMessagesWithAuth returns all non-summary messages in ascending order", async () => {
    const { getChatMessagesWithAuth } = await loadModule()
    const messages = [
      makeMessage("s0", new Date("2025-04-01T00:00:01.000Z")),
      makeMessage("s1", new Date("2025-04-01T00:00:02.000Z")),
      makeMessage("s2", new Date("2025-04-01T00:00:03.000Z")),
    ]
    const trx = createMessageTrxMock({
      summaries: [],
      messages,
    })

    const result = await getChatMessagesWithAuth(
      trx as any,
      "chat-1",
      "user@example.com",
    )

    expect(result.map((m) => m.externalId)).toEqual(["s0", "s1", "s2"])
  })

  test("when exactly N messages exist after the boundary, all are returned in ascending order", async () => {
    const { getChatMessagesUntilCompaction } = await loadModule()
    const cutoff = new Date("2025-05-01T00:00:00.000Z")
    const after = [
      makeMessage("t0", new Date("2025-05-01T00:00:01.000Z")),
      makeMessage("t1", new Date("2025-05-01T00:00:02.000Z")),
      makeMessage("t2", new Date("2025-05-01T00:00:03.000Z")),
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

    expect(result.map((m) => m.externalId)).toEqual(["t0", "t1", "t2"])
  })
})
