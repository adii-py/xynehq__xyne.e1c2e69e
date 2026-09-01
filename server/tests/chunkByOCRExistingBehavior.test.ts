/**
 * Held-out regression tests for the stable chunkByOCR public API.
 *
 * These cases cover long-standing, unchanged chunking behavior (text
 * block assembly, page-number tracking, and chunk splitting across the
 * byte limit). They are written against the public chunkByOCR export so
 * they stay valid regardless of the OCR pipeline entry point.
 */
import { describe, expect, test } from "bun:test"
import { chunkByOCR } from "../lib/chunkByOCR"

type TestOcrBlock = {
  block_label: string
  block_content: string
  block_bbox: number[]
  image_index?: number
}
type TestOcrResponse = Record<string, TestOcrBlock[]>

describe("chunkByOCR stable chunking behavior", () => {
  test("assembles text blocks on the same page into a single chunk", async () => {
    const ocrResponse: TestOcrResponse = {
      "1": [
        { block_label: "paragraph", block_content: "Hello world", block_bbox: [0, 0, 10, 10] },
        { block_label: "paragraph", block_content: "  second  sentence  ", block_bbox: [0, 10, 10, 20] },
      ],
    }

    const result = await chunkByOCR("doc-stable-single", ocrResponse, {})

    expect(result.chunks.length).toBe(1)
    expect(result.chunks[0]).toBe("Hello world second sentence")
    expect(result.chunks_pos).toEqual([0])
    expect(result.chunks_map[0].page_numbers).toEqual([1])
    expect(result.image_chunks).toEqual([])
    expect(result.image_chunks_map).toEqual([])
  })

  test("splits oversized text into multiple continuation chunks", async () => {
    // Exceeds the default 1024-byte chunk limit so it must be split.
    const bigText = "word ".repeat(400)
    const ocrResponse: TestOcrResponse = {
      "1": [
        { block_label: "paragraph", block_content: bigText, block_bbox: [0, 0, 10, 10] },
      ],
    }

    const result = await chunkByOCR("doc-stable-split", ocrResponse, {})

    expect(result.chunks.length).toBeGreaterThan(1)
    expect(result.chunks_pos.length).toBe(result.chunks.length)
    expect(result.chunks_map.length).toBe(result.chunks.length)
    // Each subsequent chunk carries the continuation marker.
    expect(result.chunks[1]?.includes("(continued)")).toBe(true)
    // Continuation chunks belong to the same page.
    for (const meta of result.chunks_map) {
      expect(meta.page_numbers).toEqual([1])
    }
  })
})
