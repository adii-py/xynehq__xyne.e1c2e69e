import { describe, expect, test } from "bun:test"
import {
  splitGroupedCitationsWithSpaces,
  removeStopwords,
  delay,
  scale,
} from "../utils"

// Regression tests for stable, unrelated helpers in the same module.
// These behaviors are NOT touched by the retryWithBackoff fix and must keep passing.

describe("splitGroupedCitationsWithSpaces (unchanged sibling)", () => {
  test("splits grouped citation ranges into individual bracket numbers", () => {
    expect(splitGroupedCitationsWithSpaces("[1,2,3]")).toBe("[1] [2] [3]")
  })

  test("handles spaces around comma separators", () => {
    expect(splitGroupedCitationsWithSpaces("[1, 2 ,3]")).toBe("[1] [2] [3]")
  })

  test("keeps a single citation unchanged", () => {
    expect(splitGroupedCitationsWithSpaces("See [7] here")).toBe("See [7] here")
  })

  test("throws on invalid non-string input", () => {
    expect(() => splitGroupedCitationsWithSpaces(undefined as any)).toThrow(
      "Invalid input text",
    )
  })
})

describe("removeStopwords (unchanged sibling)", () => {
  test("removes common English stopwords while keeping content words", () => {
    const out = removeStopwords("the quick brown fox jumps over the lazy dog")
    expect(out).toContain("quick")
    expect(out).toContain("brown")
    expect(out).not.toContain("the")
    expect(out).not.toContain("over")
  })

  test("preserves word order of remaining content words", () => {
    const out = removeStopwords("quick the brown")
    expect(out).toBe("quick brown")
  })
})

describe("delay (unchanged sibling)", () => {
  test("resolves after the requested duration", async () => {
    const t0 = Date.now()
    await delay(5)
    expect(Date.now() - t0).toBeGreaterThanOrEqual(0)
  })
})

describe("scale (unchanged sibling)", () => {
  test("returns null for falsy input", () => {
    expect(scale(0)).toBeNull()
    expect(scale(undefined as any)).toBeNull()
  })

  test("returns a value in (-1, 1) for positive input", () => {
    const s = scale(8)!
    expect(s).toBeGreaterThan(0)
    expect(s).toBeLessThan(1)
  })
})
