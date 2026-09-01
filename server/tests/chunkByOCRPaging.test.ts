/**
 * Chunking page tracking tests.
 *
 * Verifies that OCR chunks correctly report the set of pages they span and
 * that image blocks without any textual description are not emitted.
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

const IMAGE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ocr-paging-"))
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

function imageBlock(index: number, content?: string): OcrBlock {
  return {
    block_label: "image",
    block_content: content ?? "",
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

describe("chunkByOCR page tracking", () => {
  test("a text chunk spanning two pages reports both page numbers", async () => {
    const docId = `span-${Date.now()}`
    usedDocs.push(docId)
    const result = await run(docId, {
      "1": [textBlock("First page paragraph content.")],
      "2": [textBlock("Second page paragraph content.")],
    })

    expect(result.chunks).toHaveLength(1)
    expect(result.chunks_map).toHaveLength(1)
    const meta = result.chunks_map[0]
    expect(meta.page_numbers).toEqual([1, 2])
    expect(result.chunks_pos).toEqual([0])
  })

  test("an image block without a description produces no image chunk and no saved file", async () => {
    const docId = `noskip-${Date.now()}`
    usedDocs.push(docId)
    const result = await run(
      docId,
      { 1: [textBlock("Some text."), imageBlock(0, "")], 2: [] },
      { 0: PNG_BUFFER },
      { 0: { pageIndex: 1 } },
    )

    expect(result.image_chunks).toHaveLength(0)
    expect(result.image_chunks_map).toHaveLength(0)

    const dir = path.join(IMAGE_DIR, docId)
    const files = fs.existsSync(dir) ? fs.readdirSync(dir) : []
    expect(files).toHaveLength(0)
  })

  test("image chunks report the page they originate from as an array", async () => {
    const docId = `imgpage-${Date.now()}`
    usedDocs.push(docId)
    const result = await run(
      docId,
      { 3: [imageBlock(0, "A description of the figure")] },
      { 0: PNG_BUFFER },
      { 0: { pageIndex: 3 } },
    )

    expect(result.image_chunks).toEqual(["A description of the figure"])
    expect(result.image_chunks_map).toHaveLength(1)
    expect(result.image_chunks_map[0].page_numbers).toEqual([3])
  })
})
