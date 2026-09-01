import { describe, expect, test } from "bun:test"
import {
  meetingPromptJson,
  rewriteQuerySystemPrompt,
  userChatSystem,
} from "@/ai/prompts"

describe("stable adjacent prompt behavior", () => {
  test("rewriteQuerySystemPrompt reflects whether search context is available", () => {
    const withContext = rewriteQuerySystemPrompt(true)
    const withoutContext = rewriteQuerySystemPrompt(false)
    expect(withContext).toContain(
      "Use the provided search context to inform and enhance the rewritten queries",
    )
    expect(withoutContext).not.toContain("Use the provided search context")
    expect(withoutContext).toContain('"rewrittenQueries"')
  })

  test("userChatSystem embeds the user context when provided", () => {
    const withUser = userChatSystem("alice@example.com")
    const withoutUser = userChatSystem("")
    expect(withUser).toContain("Context of the user you are chatting with")
    expect(withUser).toContain("alice@example.com")
    expect(withoutUser).not.toContain("Context of the user")
  })

  test("meetingPromptJson surfaces calendar sources and time fields for meeting lookups", () => {
    const prompt = meetingPromptJson(
      "ctx",
      "retrieved meeting context",
      "2024-05-01",
    )
    expect(prompt).toContain("Calendar Events")
    expect(prompt).toContain("Start and end times")
    expect(prompt.toLowerCase()).toContain("attendees")
  })
})
