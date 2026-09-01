import { processMessage } from "@/api/chat"
import { splitGroupedCitationsWithSpaces } from "@/utils"
import { describe, expect, test } from "bun:test"

describe("grouped citation handling", () => {
  test("processMessage splits grouped citations into individual citations", () => {
    const text = "See references [1,2,3] here"
    const citationMap = { 1: 0, 2: 1, 3: 2 }
    const processed = processMessage(text, citationMap)
    expect(processed).toBe("See references [1] [2] [3] here")
  })

  test("splitGroupedCitationsWithSpaces preserves empty groups", () => {
    const text = "Empty groups [] and [,,,] and [, ,]"
    const result = splitGroupedCitationsWithSpaces(text)
    expect(result).toBe("Empty groups [] and [,,,] and [, ,]")
  })
})
