import { deepResearchPrompt, webSearchSystemPrompt } from "@/ai/prompts"
import { describe, expect, test } from "bun:test"

describe("deep research prompt (adjacent web-search prompt) regression", () => {
  test("deepResearchPrompt includes the user context", () => {
    const prompt = deepResearchPrompt("analyst@company.com")
    expect(prompt).toContain("analyst@company.com")
  })

  test("deepResearchPrompt instructs an evidence-driven research report approach", () => {
    const prompt = deepResearchPrompt("someone@example.com")
    expect(prompt).toMatch(/evidence-driven report/i)
    expect(prompt).toMatch(/professional research assistant/i)
  })

  test("webSearchSystemPrompt without an agent yields a standalone web-search prompt", () => {
    const prompt = webSearchSystemPrompt("person@example.com")
    expect(prompt).toContain("person@example.com")
    expect(prompt).toMatch(/web search/i)
    expect(prompt).not.toContain("Agent Instructions")
  })
})
