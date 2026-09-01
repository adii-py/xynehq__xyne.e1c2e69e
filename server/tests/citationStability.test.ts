import { processMessage } from "@/api/chat"
import { splitGroupedCitationsWithSpaces } from "@/utils"
import { describe, expect, test } from "bun:test"

describe("stable citation behavior", () => {
  test("processMessage maps single non-grouped citations", () => {
    const text = "See references[1] here"
    const citationMap = { 1: 0 }
    expect(processMessage(text, citationMap)).toBe("See references[1] here")
  })

  test("processMessage removes citations whose index is absent from the map", () => {
    const text = "Valid[1] and invalid[5] citations"
    const citationMap = { 1: 0 }
    expect(processMessage(text, citationMap)).toBe(
      "Valid[1] and invalid citations",
    )
  })

  test("processMessage handles non-sequential mapping", () => {
    const text = "First[1] and third[3] citation"
    const citationMap = { 1: 0, 3: 1 }
    expect(processMessage(text, citationMap)).toBe(
      "First[1] and third[2] citation",
    )
  })

  test("splitGroupedCitationsWithSpaces splits digit groups and leaves non-numeric content untouched", () => {
    const text = "Refs [1,2] and [4] end and [1,a,2]"
    expect(splitGroupedCitationsWithSpaces(text)).toBe(
      "Refs [1] [2] and [4] end and [1,a,2]",
    )
  })
})
