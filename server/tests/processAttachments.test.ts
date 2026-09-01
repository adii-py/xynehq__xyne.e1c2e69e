import { describe, expect, test } from "bun:test"
import { processAttachments } from "@/api/chat/pi-mono/attachments"

describe("processAttachments", () => {
  test("returns empty fragments and summary when there is nothing to attach", async () => {
    const result = await processAttachments({
      fileIds: [],
      threadIds: [],
      message: "",
      email: "person@example.com",
      userTimezone: "UTC",
      dateForAI: "2024-01-01",
      userId: 1,
      workspaceId: 1,
    })

    expect(result).toEqual({ fragments: [], summary: "" })
  })

  test("returns empty result when only thread ids are supplied", async () => {
    const result = await processAttachments({
      fileIds: [],
      threadIds: ["thread-123"],
      message: "please summarize",
      email: "person@example.com",
      userTimezone: "UTC",
      dateForAI: "2024-01-01",
      userId: 1,
      workspaceId: 1,
    })

    expect(result).toEqual({ fragments: [], summary: "" })
  })
})
