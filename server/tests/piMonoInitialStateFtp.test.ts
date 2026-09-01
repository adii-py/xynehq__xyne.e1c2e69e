import { describe, expect, test } from "bun:test"
import { createInitialXyneState } from "../api/chat/pi-mono/adapter"

function makeState(over: Partial<{
  email: string
  workspaceId: string
  userId: string
  chatExternalId: string
  messageText: string
  messageTimestamp: string
}> = {}) {
  return createInitialXyneState(
    over.email ?? "user@example.com",
    over.workspaceId ?? "workspace-1",
    over.userId ?? "user-1",
    over.chatExternalId ?? "chat-1",
    over.messageText ?? "Hello",
    over.messageTimestamp ?? "2024-01-01T00:00:00Z",
  )
}

describe("createInitialXyneState reviewCount", () => {
  test("a fresh Xyne session starts with zero completed reviews", () => {
    const state = makeState()
    expect(state.reviewCount).toBe(0)
  })

  test("reviewCount does not accumulate across state creations with empty inputs", () => {
    // Edge path: empty strings still produce a well-formed, un-reviewed state.
    const first = makeState({
      email: "",
      workspaceId: "",
      userId: "",
      chatExternalId: "",
      messageText: "",
      messageTimestamp: "",
    })
    const second = makeState({
      email: "",
      workspaceId: "",
      userId: "",
      chatExternalId: "",
      messageText: "",
      messageTimestamp: "",
    })
    // Each call creates an independent fresh session, never carrying over a review count.
    expect(first.reviewCount).toBe(0)
    expect(second.reviewCount).toBe(0)
  })
})
