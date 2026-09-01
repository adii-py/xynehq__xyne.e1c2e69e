import { processMessage, textToCitationIndex } from "@/api/chat/utils"
import { splitGroupedCitationsWithSpaces } from "@/utils"
import { describe, expect, test } from "bun:test"

describe("citation indexing stability", () => {
  test("extracts a single citation index from referenced text", () => {
    const text = "As documented in the paper[7] the result holds."
    const matches = Array.from(text.matchAll(textToCitationIndex))
    expect(matches).toHaveLength(1)
    expect(matches[0][1]).toBe("7")
  })

  test("preserves original citation numbers when indices are already sequential", () => {
    const text = "See references[1] and[2] here[3]"
    const citationMap = { 1: 0, 2: 1, 3: 2 }
    expect(processMessage(text, citationMap)).toBe(
      "See references[1] and[2] here[3]",
    )
  })
})

describe("grouped citation splitting stability", () => {
  test("splits a grouped citation with spaces into individual citations", () => {
    const text = "This is a test [3, 20, 22] for citations."
    expect(splitGroupedCitationsWithSpaces(text)).toBe(
      "This is a test [3] [20] [22] for citations.",
    )
  })

  test("leaves empty bracket groups untouched", () => {
    const text = "Empty groups [] and [,,,] and [, ,]"
    expect(splitGroupedCitationsWithSpaces(text)).toBe(
      "Empty groups [] and [,,,] and [, ,]",
    )
  })
})
