import { describe, expect, test } from "bun:test"
import { createInitialXyneState } from "../api/chat/pi-mono/adapter"

describe("createInitialXyneState default review scheduling", () => {
  test("review scheduling defaults are stable and empty until the first turn", () => {
    const state = createInitialXyneState(
      "user@example.com",
      "workspace-1",
      "user-1",
      "chat-1",
      "Hello",
      "2024-01-01T00:00:00Z",
    )
    expect(state.review.reviewFrequency).toBe(5)
    expect(state.review.lastReviewTurn).toBeNull()
    expect(state.review.lastReviewedFragmentIndex).toBe(0)
    expect(state.review.outstandingAnomalies).toEqual([])
    expect(state.review.clarificationQuestions).toEqual([])
    expect(state.review.lastReviewResult).toBeNull()
    expect(state.review.lockedByFinalSynthesis).toBe(false)
    expect(state.review.lockedAtTurn).toBeNull()
  })

  test("identity counters and retry limits are initialized to their defaults", () => {
    const state = createInitialXyneState(
      "user@example.com",
      "workspace-1",
      "user-1",
      "chat-1",
      "Hello",
      "2024-01-01T00:00:00Z",
    )
    expect(state.turnCount).toBe(0)
    expect(state.retryCount).toBe(0)
    expect(state.maxRetries).toBe(3)
    expect(state.clarifications).toEqual([])
    expect(state.plan).toBeNull()
    expect(state.currentSubTask).toBeNull()
    expect(state.allFragments).toEqual([])
    expect(state.toolCallHistory).toEqual([])
  })

  test("caller inputs are mapped into user, chat, and message fields", () => {
    const state = createInitialXyneState(
      "alice@example.com",
      "workspace-9",
      "user-77",
      "chat-42",
      "Summarize this",
      "2024-03-15T10:00:00Z",
    )
    expect(state.user.email).toBe("alice@example.com")
    expect(state.user.workspaceId).toBe("workspace-9")
    expect(state.user.id).toBe("user-77")
    expect(state.chat.externalId).toBe("chat-42")
    expect(state.message.text).toBe("Summarize this")
    expect(state.message.timestamp).toBe("2024-03-15T10:00:00Z")
  })
})
