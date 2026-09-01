import { describe, expect, test } from "bun:test"
import {
  answerContextMapFromFragments,
  constructToolContext,
} from "@/ai/context"

describe("schema context helpers (stable regressions)", () => {
  test("answerContextMapFromFragments renders indexed fragments", () => {
    const fragments = [
      { id: "a", content: "first doc", source: {}, confidence: 1 },
      { id: "b", content: "second doc", source: {}, confidence: 1 },
    ]
    const out = answerContextMapFromFragments(fragments as any)
    expect(out).toBe("[index 1] first doc\n\n[index 2] second doc")
  })

  test("answerContextMapFromFragments returns empty for no fragments", () => {
    expect(answerContextMapFromFragments([])).toBe("")
    expect(answerContextMapFromFragments(undefined as any)).toBe("")
  })

  test("constructToolContext enumerates the tool schema fields", () => {
    const toolSchema = JSON.stringify({
      location: { type: "string", description: "city" },
      limit: { type: "number", default: 10 },
    })
    const out = constructToolContext(toolSchema, "searchPlaces", "Search nearby places")
    expect(out).toContain("Tool Name: searchPlaces")
    expect(out).toContain("Tool Description: Search nearby places")
    expect(out).toContain(`- location: ${JSON.stringify({ type: "string", description: "city" })}`)
    expect(out).toContain(`- limit: ${JSON.stringify({ type: "number", default: 10 })}`)
  })
})
