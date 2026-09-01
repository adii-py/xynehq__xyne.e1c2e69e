import { describe, expect, test } from "bun:test"
import { fetchThreadMessages } from "@/integrations/slack"

type Msg = { ts: string; text: string }

type Page = { messages?: Msg[]; next_cursor?: string }

function repliesClient(pages: Page[]) {
  let call = 0
  const client: any = {
    conversations: {
      replies: async () => {
        const page = pages[Math.min(call, pages.length - 1)]
        call++
        return {
          ok: true,
          messages: page.messages,
          response_metadata: page.next_cursor
            ? { next_cursor: page.next_cursor }
            : undefined,
        }
      },
    },
  }
  return client
}

describe("fetchThreadMessages", () => {
  test("returns every thread message including the parent message", async () => {
    const client = repliesClient([
      {
        messages: [
          { ts: "1", text: "parent" },
          { ts: "2", text: "reply-1" },
          { ts: "3", text: "reply-2" },
        ],
      },
    ])

    const result = await fetchThreadMessages(client, "C123", "1.0")
    expect(result).toEqual([
      { ts: "1", text: "parent" },
      { ts: "2", text: "reply-1" },
      { ts: "3", text: "reply-2" },
    ])
  })

  test("keeps the parent message when it is the only message on a page", async () => {
    const client = repliesClient([{ messages: [{ ts: "5", text: "parent" }] }])

    const result = await fetchThreadMessages(client, "C123", "5.0")
    expect(result).toEqual([{ ts: "5", text: "parent" }])
  })

  test("preserves every message when replies span multiple pages", async () => {
    const client = repliesClient([
      {
        messages: [
          { ts: "1", text: "parent" },
          { ts: "2", text: "reply-1" },
        ],
        next_cursor: "abc",
      },
      {
        messages: [
          { ts: "3", text: "reply-2" },
          { ts: "4", text: "reply-3" },
        ],
      },
    ])

    const result = await fetchThreadMessages(client, "C123", "1.0")
    expect(result).toEqual([
      { ts: "1", text: "parent" },
      { ts: "2", text: "reply-1" },
      { ts: "3", text: "reply-2" },
      { ts: "4", text: "reply-3" },
    ])
  })
})
