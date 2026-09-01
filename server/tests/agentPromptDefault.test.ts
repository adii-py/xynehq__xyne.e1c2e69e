import { describe, expect, test } from "bun:test"
import { SearchQueryToolContextPrompt, withToolQueryPrompt } from "@/ai/prompts"
import { agentSearchQueryPrompt } from "@/ai/agentPrompts"

describe("default (non-agent) prompt behavior", () => {
  test("tool selection prompt without an agent uses the generic app set", () => {
    const out = SearchQueryToolContextPrompt("user context", "tool context", "scratchpad")
    expect(out).toContain("You are an enterprise-grade permission-aware")
    expect(out).toContain("gmail")
    expect(out).toContain("google-drive")
    expect(out).toContain("google-calendar")
    expect(out).not.toContain("**agent context**")
  })

  test("query classifier with an empty agent prompt is not grounded", () => {
    const out = agentSearchQueryPrompt("user context", {
      name: "A",
      description: "D",
      prompt: "",
      sources: [],
    })
    expect(out).toContain(
      "permission aware retrieval-augmented generation (RAG) system",
    )
    expect(out).not.toContain("**agent context**")
  })

  test("answer generation prompt without an agent stays a plain RAG prompt", () => {
    const out = withToolQueryPrompt("user context", "tool context", "tool output")
    expect(out).toContain(
      "permission aware retrieval-augmented generation (RAG) system",
    )
    expect(out).not.toContain("**agent context**")
  })
})
