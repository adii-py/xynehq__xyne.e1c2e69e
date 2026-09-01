import { describe, expect, test } from "bun:test"
import { searchQueryPrompt, searchQueryReasoningPromptV2 } from "@/ai/prompts"

describe("searchQueryReasoningPromptV2 (unchanged sibling)", () => {
  test("embeds the provided user context into the reasoning guidance", () => {
    const prompt = searchQueryReasoningPromptV2("alice in product design")
    expect(prompt).toContain("alice in product design")
    expect(prompt).toContain("queryRewrite")
    expect(prompt).toContain("answer")
  })

  test("embeds an empty user context without index/range errors", () => {
    const prompt = searchQueryReasoningPromptV2("")
    expect(typeof prompt).toBe("string")
    expect(prompt.length).toBeGreaterThan(0)
  })
})

describe("searchQueryPrompt (unchanged sibling)", () => {
  test("embeds the user context and the current date", () => {
    const prompt = searchQueryPrompt("bob in platform eng", "2025-03-04")
    expect(prompt).toContain("bob in platform eng")
    expect(prompt).toContain("2025-03-04")
    expect(prompt).toContain("user query")
  })
})
