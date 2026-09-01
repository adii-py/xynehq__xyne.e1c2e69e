import { describe, expect, test, mock } from "bun:test"
import { IngestionState } from "@/integrations/ingestionState"
import { safeConversationHistory, insertChannelMessages } from "@/integrations/slack"
import type { SlackOAuthIngestionState } from "@/db/schema"

const initialState: SlackOAuthIngestionState = {
  app: "slack",
  authType: "oauth",
  currentChannelId: undefined,
  lastMessageTs: undefined,
  lastUpdated: new Date().toISOString(),
}

describe("resumable slack ingestion", () => {
  test("safeConversationHistory forwards the latest timestamp for incremental sync", async () => {
    const history = mock(() =>
      Promise.resolve({ ok: true, messages: [], response_metadata: {} }),
    )
    const client = { conversations: { history } } as any

    await safeConversationHistory(client, "C123", undefined, "0", "1700000000.123")

    expect(history).toHaveBeenCalledTimes(1)
    const callArgs = history.mock.calls[0][0]
    expect(callArgs.channel).toBe("C123")
    expect(callArgs.limit).toBe(999)
    expect(callArgs.oldest).toBe("0")
    expect(callArgs.latest).toBe("1700000000.123")
  })

  test("insertChannelMessages writes progress to ingestion state every 10 messages", async () => {
    const messages = Array.from({ length: 12 }, (_, i) => ({
      type: "message",
      ts: `170000000${i}.0${i}`,
      text: "",
    }))
    const history = mock(() =>
      Promise.resolve({
        ok: true,
        messages,
        response_metadata: {},
      }),
    )
    const client = { conversations: { history } } as any
    const abort = new AbortController()
    const tracker = { updateUserStats: mock(() => {}) } as any

    const state = new IngestionState<SlackOAuthIngestionState>(
      1,
      1,
      1,
      {} as any,
      initialState,
    )

    await insertChannelMessages(
      "user@example.com",
      client,
      "C123",
      abort,
      new Map(),
      tracker,
      "0",
      new Map(),
      state,
    )

    const saved = state.get()
    expect(saved.currentChannelId).toBe("C123")
    expect(saved.lastMessageTs).toBe(messages[9].ts)
  })

  test("insertChannelMessages stops immediately when the job is aborted", async () => {
    const history = mock(() =>
      Promise.resolve({ ok: true, messages: [], response_metadata: {} }),
    )
    const client = { conversations: { history } } as any
    const aborted = new AbortController()
    aborted.abort()
    const tracker = { updateUserStats: mock(() => {}) } as any

    const state = new IngestionState<SlackOAuthIngestionState>(
      1,
      1,
      1,
      {} as any,
      initialState,
    )

    await insertChannelMessages(
      "user@example.com",
      client,
      "C123",
      aborted,
      new Map(),
      tracker,
      "0",
      new Map(),
      state,
    )

    expect(history).not.toHaveBeenCalled()
  })
})
