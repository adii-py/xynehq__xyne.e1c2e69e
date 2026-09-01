import { describe, expect, test, mock } from "bun:test"

mock.module("./lib/extractOutlineWithLLM", () => ({
  extractOutlineWithllm: async () => undefined,
}))

const OPS = {
  showText: 44,
  showSpacedText: 45,
  nextLineShowText: 46,
  nextLineSetSpacingShowText: 47,
  transform: 12,
  save: 10,
  restore: 11,
  setTextMatrix: 13,
  moveText: 14,
  paintImageXObject: 70,
  paintImageXObjectRepeat: 71,
  paintInlineImageXObject: 72,
  paintImageMaskXObject: 73,
}

interface TextItem {
  str: string
  transform?: number[]
  height?: number
  hasEOL?: boolean
}

// scenario is assigned before each test and read lazily by the mock factory.
let scenario: { doc: any }

mock.module("pdfjs-dist/legacy/build/pdf.mjs", () => ({
  getDocument: () => ({ promise: Promise.resolve(scenario.doc) }),
  OPS,
  VerbosityLevel: { ERRORS: 0 },
  ImageKind: { GRAYSCALE_1BPP: 1, RGB_24BPP: 2, RGBA_32BPP: 3 },
}))

import { extractTextAndImagesWithChunksFromPDF } from "@/pdfChunks"

function makePage(
  opList: { fnArray: number[]; argsArray: unknown[][] },
  textItems: TextItem[],
) {
  return {
    async getOperatorList() {
      return opList
    },
    async getTextContent() {
      return { items: textItems }
    },
    async cleanup() {},
  }
}

function makeDoc(pages: unknown[], outline: unknown[] = []) {
  return {
    numPages: pages.length,
    async getPage(n: number) {
      return pages[n - 1]
    },
    async getOutline() {
      return outline
    },
    async destroy() {},
  }
}

const joined = (chunks: string[]) => chunks.join("\n")

describe("PDF ingest text extraction", () => {
  test("uses only textContent paragraphs and ignores operator-level fallback text", async () => {
    scenario = {
      doc: makeDoc([
        makePage(
          { fnArray: [OPS.showText], argsArray: [["FallbackExtra"]] },
          [{ str: "Hello", transform: [1, 0, 0, 1, 0, 700], height: 10, hasEOL: true }],
        ),
      ]),
    }

    const res = await extractTextAndImagesWithChunksFromPDF(new Uint8Array([1, 2, 3]))
    expect(res.text_chunks.length).toBeGreaterThan(0)
    expect(joined(res.text_chunks)).toContain("Hello")
    expect(joined(res.text_chunks)).not.toContain("FallbackExtra")
  })

  test("produces no text chunks when only operator-level text is present", async () => {
    scenario = {
      doc: makeDoc([
        makePage({ fnArray: [OPS.showText], argsArray: [["GhostText"]] }, []),
      ]),
    }

    const res = await extractTextAndImagesWithChunksFromPDF(new Uint8Array([1, 2, 3]))
    expect(res.text_chunks).toHaveLength(0)
  })
})
