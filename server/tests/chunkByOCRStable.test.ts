/**
 * Stable OCR chunking behavior tests.
 *
 * Exercises adjacent, stable behavior in the chunking pipeline: text chunk
 * content, chunk positioning, and image chunk emission for images that have
 * a description. These behaviors are independent of the page-tracking fix.
 */
import { describe, expect, test, afterEach } from "bun:test"
import * as fs from "fs"
import * as path from "path"
import * as os from "os"
import { chunkByOCR } from "@/lib/chunkByOCR"
import type { ProcessingResult } from "@/services/fileProcessor"

type OcrBlock = {
  block_label: string
  block_content: string
  block_bbox: number[]
  image_index?: number
}
type OcrResponse = Record<string, OcrBlock[]>

const IMAGE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ocr-stable-"))
process.env.IMAGE_DIR = IMAGE_DIR

// 1x1 transparent PNG
const PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
)

function textBlock(content: string, label = "paragraph"): OcrBlock {
  return {
    block_label: label,
    block_content: content,
    block_bbox: [0, 0, 100, 100],
  }
}

function imageBlock(index: number, content: string): OcrBlock {
  return {
    block_label: "image",
    block_content: content,
    block_bbox: [0, 0, 100, 100],
    image_index: index,
  }
}

async function run(
  docId: string,
  ocrResponse: OcrResponse,
  images: Record<number, Buffer> = {},
  imageMetadata: Record<number, { pageIndex: number }> = {},
): Promise<ProcessingResult> {
  return chunkByOCR(docId, ocrResponse, images, imageMetadata)
}

const usedDocs: string[] = []

afterEach(() => {
  for (const docId of usedDocs) {
    const dir = path.join(IMAGE_DIR, docId)
    try {
      fs.rmSync(dir, { recursive: true, force: true })
    } catch {
      // ignore
    }
  }
  usedDocs.length = 0
})

describe("chunkByOCR stable behavior", () => {
  test("emits a text chunk for a single page with normalized content", async () => {
    const docId = `single-${Date.now()}`
    usedDocs.push(docId)
    const result = await run(docId, {
      "1": [textBlock("Hello   world"), textBlock("second sentence.")],
    })

    expect(result.chunks).toEqual(["Hello world second sentence."])
    expect(result.chunks_pos).toEqual([0])
    expect(result.chunks_map).toHaveLength(1)
  })

  test("an image with a description is saved to disk and emitted as an image chunk", async () => {
    const docId = `imgsaved-${Date.now()}`
    usedDocs.push(docId)
    const result = await run(
      docId,
      { 1: [imageBlock(0, "A chart of quarterly revenue")] },
      { 0: PNG_BUFFER },
      { 0: { pageIndex: 1 } },
    )

    expect(result.image_chunks).toEqual(["A chart of quarterly revenue"])
    expect(result.image_chunks_pos).toEqual([0])
    expect(result.image_chunks_map).toHaveLength(1)

    const dir = path.join(IMAGE_DIR, docId)
    expect(fs.existsSync(dir)).toBe(true)
    const files = fs.readdirSync(dir)
    expect(files).toHaveLength(1)
    expect(files[0]).toMatch(/\.png$/)
  })

  test("oversized page text is split into multiple chunks with continued markers", async () => {
    const docId = `split-${Date.now()}`
    usedDocs.push(docId)
    // A large paragraph that exceeds the default 1024-byte chunk limit.
    const paragraph = "The quick brown fox jumps over the lazy dog. ".repeat(40)
    const result = await run(docId, {
      "1": [textBlock(paragraph)],
    })

    expect(result.chunks.length).toBeGreaterThan(1)
    const joined = result.chunks.join(" ").replace(/\(continued\) /g, "")
    for (const word of paragraph.split(" ")) {
      expect(joined).toContain(word)
    }
    expect(result.chunks_map.length).toBe(result.chunks.length)
  })

  test("empty pages and empty text blocks are ignored without breaking output", async () => {
    const docId = `empty-${Date.now()}`
    usedDocs.push(docId)
    const result = await run(docId, {
      "1": [textBlock("")],
      "2": [textBlock("   ")],
      "3": [textBlock("Real content on page three.")],
    })

    expect(result.chunks).toContain("Real content on page three.")
  })
})
