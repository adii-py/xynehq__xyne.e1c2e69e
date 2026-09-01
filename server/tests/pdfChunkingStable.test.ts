import { describe, expect, test } from "bun:test"
import { chunkByOCR } from "../lib/chunkByOCR"

/**
 * Adjacent stable behavior of the OCR text chunking pipeline that is
 * unrelated to the PDF table markup conversion fix. These cover general
 * text-block normalization and chunk metadata assembly.
 */

describe("PDF OCR text chunking (stable behavior)", () => {
  test("embedded paragraph whitespace and line breaks are collapsed", async () => {
    const result = await chunkByOCR(
      "pdf-text-normalization",
      {
        "1": [
          {
            block_label: "paragraph",
            block_content: "  Hello   world\n from  OCR  ",
            block_bbox: [0, 0, 0, 0],
          },
        ],
      },
      {},
      {},
    )

    expect(result.chunks).toHaveLength(1)
    expect(result.chunks[0]).toBe("Hello world from OCR")
  })

  test("multiple blocks on one page merge into a single chunk", async () => {
    const result = await chunkByOCR(
      "pdf-multi-block-merge",
      {
        "1": [
          {
            block_label: "paragraph",
            block_content: "First line",
            block_bbox: [0, 0, 0, 0],
          },
          {
            block_label: "paragraph",
            block_content: "Second line",
            block_bbox: [0, 0, 0, 0],
          },
        ],
      },
      {},
      {},
    )

    expect(result.chunks).toHaveLength(1)
    expect(result.chunks[0]).toBe("First line Second line")
    expect(result.chunks_map).toHaveLength(1)
    expect(result.chunks_map[0].page_numbers).toEqual([1])
    expect(result.chunks_map[0].block_labels).toEqual(["paragraph"])
  })
})
