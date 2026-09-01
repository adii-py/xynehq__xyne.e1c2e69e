import { describe, expect, test } from "bun:test"
import { extractFootnotes, postProcessText } from "@/doc"

const textElement = (content: string) => ({
  paragraph: {
    elements: [{ textRun: { content } }],
  },
})

describe("extractFootnotes", () => {
  test("renders each footnote on its own line with its footnote id", () => {
    const document = {
      footnotes: {
        n1: { footnoteId: "1", content: [textElement("Note A")] },
        n2: { footnoteId: "2", content: [textElement("Note B")] },
      },
    }

    const result = extractFootnotes(document as any)
    expect(result).toBe("[^1]: Note A\n\n[^2]: Note B\n\n")
  })

  test("returns an empty string when there are no footnotes", () => {
    expect(extractFootnotes({} as any)).toBe("")
  })
})

describe("postProcessText", () => {
  test("merges consecutive non-empty lines into a single paragraph line", () => {
    expect(postProcessText("Foo\nBar")).toBe("Foo Bar")
  })

  test("keeps a trailing heading on its own line while merging paragraph text", () => {
    expect(postProcessText("Foo\nBar\n# Heading")).toBe("Foo Bar\n# Heading")
  })
})
