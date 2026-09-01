import { describe, expect, test } from "bun:test"
import { extractHeadersAndFooters } from "@/doc"

const textElement = (content: string) => ({
  paragraph: {
    elements: [{ textRun: { content } }],
  },
})

describe("extractHeadersAndFooters", () => {
  test("joins multiple header elements without inserting a space", () => {
    const document = {
      headers: {
        header1: {
          content: [textElement("Hello"), textElement("World")],
        },
      },
    }

    const result = extractHeadersAndFooters(document as any)
    // Each element is a separate paragraph with a trailing newline; the
    // elements must be concatenated directly, without an extra space injected
    // between them (a regression of the header join behavior).
    expect(result).toBe("Header (header1):\nHello\nWorld\n\n\n")
  })

  test("preserves trailing whitespace when only a footer is present", () => {
    const document = {
      footers: {
        footer1: {
          content: [textElement("World")],
        },
      },
    }

    const result = extractHeadersAndFooters(document as any)
    // Trailing newlines after the footer block must be preserved rather than
    // trimmed away.
    expect(result).toBe("Footer (footer1):\nWorld\n\n\n")
  })

  test("preserves trailing newlines for a header-only document", () => {
    const document = {
      headers: {
        h1: {
          content: [textElement("Hi")],
        },
      },
    }

    const result = extractHeadersAndFooters(document as any)
    expect(result).toBe("Header (h1):\nHi\n\n\n")
  })
})
