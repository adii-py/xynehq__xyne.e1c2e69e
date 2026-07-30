import { describe, expect, test } from "bun:test"
import { normalizeText } from "@/pdfChunks"

// Bug patch collapses all whitespace (including paragraph breaks) to a single space.
describe("suite_pdf005", () => {
  test("f2p_preserves_paragraph_breaks", () => {
    const input = "paragraph one\n\nparagraph two"
    const out = normalizeText(input)
    expect(out).toContain("\n\n")
  })

  test("f2p_strips_zero_width_space", () => {
    expect(normalizeText("pay\u200Bment")).toBe("payment")
  })

})
