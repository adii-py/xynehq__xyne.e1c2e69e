import { describe, expect, test } from "bun:test"
import { searchQueryReasoningPrompt } from "@/ai/prompts"

const openReasoningTag = /<\s*(thinking|think|reasoning|reason)\b[^>]*>/i
const closeReasoningTag = /<\/\s*(thinking|think|reasoning|reason)\b[^>]*>/i

describe("searchQueryReasoningPrompt", () => {
  test("delimits the reasoning/thinking phase with proper reasoning tags", () => {
    const prompt = searchQueryReasoningPrompt("user123 is a software engineer")
    // The model's internal reasoning phase must be explicitly delimited by
    // angle-bracket reasoning tags so the assistant knows when to reason vs.
    // when to answer the user.
    expect(openReasoningTag.test(prompt)).toBe(true)
    expect(closeReasoningTag.test(prompt)).toBe(true)
  })

  test("encloses the thinking guidance between the open and close reasoning tags, before the answer", () => {
    const prompt = searchQueryReasoningPrompt("designing a search UI")
    const open = prompt.search(openReasoningTag)
    const close = prompt.search(closeReasoningTag)
    const answer = prompt.indexOf("<answer>")
    // Every required delimiter must be present...
    expect(open).toBeGreaterThan(-1)
    expect(close).toBeGreaterThan(-1)
    expect(answer).toBeGreaterThan(-1)
    // ...the reasoning content must be enclosed by the reasoning tags...
    expect(open).toBeLessThan(close)
    // ...the answer section must come after the reasoning phase...
    expect(close).toBeLessThan(answer)
    // ...and the thinking guidance must be bounded by the reasoning tags.
    const guidance = prompt.indexOf("keep the thinking minimal")
    expect(guidance).toBeGreaterThan(open)
    expect(guidance).toBeLessThan(close)
  })

  test("keeps well-formed reasoning delimiters even when the user context is empty", () => {
    // Edge case: no user context available at call time.
    const prompt = searchQueryReasoningPrompt("")
    expect(prompt).toContain("<answer>")
    const open = prompt.search(openReasoningTag)
    const close = prompt.search(closeReasoningTag)
    expect(open).toBeGreaterThan(-1)
    expect(close).toBeGreaterThan(-1)
    expect(open).toBeLessThan(close)
    expect(close).toBeLessThan(prompt.indexOf("<answer>"))
  })
})
