import { describe, expect, test } from "bun:test"
import { cleanText, normalizeText } from "@/pdfChunks"

describe("normalizeText", () => {
  test("normalizes unicode and whitespace", () => {
    expect(normalizeText("  Hello\u00A0World\u200B  ")).toBe("Hello World")
    expect(normalizeText("A\t\tB")).toBe("A B")
  })

  test("returns empty string for empty or whitespace-only input", () => {
    expect(normalizeText("")).toBe("")
    expect(normalizeText("   ")).toBe("")
    expect(normalizeText(undefined as unknown as string)).toBe("")
  })
})

describe("cleanText", () => {
  test("joins hyphenation across line breaks", () => {
    expect(cleanText("inter-\nnational")).toBe("international")
  })

  test("collapses intra-paragraph newlines and preserves paragraph breaks", () => {
    expect(cleanText("line1\nline2\n\npara2")).toBe("line1 line2\npara2")
  })

  test("collapses letter-spaced runs and normalizes non-breaking spaces", () => {
    expect(cleanText("N A S A stays")).toBe("NASA stays")
    expect(cleanText("foo\u00A0bar\nbaz")).toBe("foo bar baz")
  })
})
