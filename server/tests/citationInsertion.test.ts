import { findOptimalCitationInsertionPoint } from "@/api/chat/utils"
import { describe, expect, test } from "bun:test"

describe("findOptimalCitationInsertionPoint - web search citations", () => {
  test("places citation at the end of a sentence (after the period), not mid-word", () => {
    const answer =
      "The search engine returned relevant results. The data supports this finding."
    const idx = findOptimalCitationInsertionPoint(answer, 20)
    // The fixed behaviour lands the citation right after the first sentence's period.
    expect(answer.slice(0, idx)).toBe(
      "The search engine returned relevant results.",
    )
    const merged = answer.slice(0, idx) + " [1]" + answer.slice(idx)
    expect(merged).toBe(
      "The search engine returned relevant results. [1] The data supports this finding.",
    )
  })

  test("skips decimal numbers and places citation at the real sentence ending", () => {
    const answer =
      "The population is 1.5 million people. This was verified by multiple sources."
    const idx = findOptimalCitationInsertionPoint(answer, 25)
    // "1.5" must not be treated as an end-of-sentence period.
    expect(answer.slice(0, idx)).toBe("The population is 1.5 million people.")
    const merged = answer.slice(0, idx) + " [2]" + answer.slice(idx)
    expect(merged).toBe(
      "The population is 1.5 million people. [2] This was verified by multiple sources.",
    )
  })

  test("places citation at the end of a paragraph when the answer spans multiple lines", () => {
    const answer =
      "Line one of the answer is here.\nLine two contains more detail.\nLine three."
    const idx = findOptimalCitationInsertionPoint(answer, 30)
    expect(idx).toBe(31)
    const merged = answer.slice(0, idx) + " [3]" + answer.slice(idx)
    expect(merged).toBe(
      "Line one of the answer is here. [3]\nLine two contains more detail.\nLine three.",
    )
  })
})
