import { describe, expect, test } from "bun:test"
import { calculateCost } from "@/utils/index"
import { replaceLinks } from "@/ai/context"

describe("calculateCost", () => {
  test("computes cost from input and output tokens", () => {
    const cost = {
      pricePerThousandInputTokens: 1,
      pricePerThousandOutputTokens: 2,
    } as any
    expect(
      calculateCost({ inputTokens: 1000, outputTokens: 1000 }, cost),
    ).toBe(3)
  })

  test("handles fractional thousands", () => {
    const cost = {
      pricePerThousandInputTokens: 3,
      pricePerThousandOutputTokens: 4,
    } as any
    expect(
      calculateCost({ inputTokens: 500, outputTokens: 250 }, cost),
    ).toBeCloseTo(2.5)
  })
})

describe("replaceLinks", () => {
  test("replaces a URL with its hostname", () => {
    const out = replaceLinks("Read more at https://example.com/path/page")
    expect(out).toContain("example.com")
    expect(out).not.toContain("https://example.com/path/page")
  })

  test("leaves plain text without links unchanged", () => {
    expect(replaceLinks("no external links here")).toBe("no external links here")
  })
})
