/**
 * Held-out tests: chunkByOCRFromBuffer behavior when the layout parsing
 * API returns no results for the submitted file.
 *
 * Regression: the public chunkByOCRFromBuffer entry point must return a
 * well-formed ProcessingResult even when the downstream layout parser
 * yields zero blocks, instead of short-circuiting with a malformed object.
 */
import { describe, expect, test, beforeEach, afterEach } from "bun:test"
import { PDFDocument } from "pdf-lib"
import { chunkByOCRFromBuffer } from "../lib/chunkByOCR"

const PROCESSING_RESULT_ARRAY_FIELDS = [
  "chunks",
  "chunks_pos",
  "image_chunks",
  "image_chunks_pos",
  "chunks_map",
  "image_chunks_map",
] as const

function emptyLayoutEnvelope(): Response {
  const outputPayload = JSON.stringify({
    result: { layoutParsingResults: [] },
  })
  return new Response(
    JSON.stringify({
      outputs: [{ data: [outputPayload] }],
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    },
  )
}

describe("chunkByOCRFromBuffer with empty layout parsing results", () => {
  let savedFetch: typeof globalThis.fetch | undefined

  beforeEach(() => {
    savedFetch = globalThis.fetch
    // Any URL the layout parser calls returns zero results.
    globalThis.fetch = (async () =>
      emptyLayoutEnvelope()) as unknown as typeof globalThis.fetch
  })

  afterEach(() => {
    globalThis.fetch = savedFetch as typeof globalThis.fetch
  })

  test("returns a well-formed ProcessingResult for a non-PDF buffer", async () => {
    const buffer = Buffer.from("just some plain text, no layout detected")
    const result = await chunkByOCRFromBuffer(buffer, "notes.txt", "doc-empty-nonpdf")

    for (const field of PROCESSING_RESULT_ARRAY_FIELDS) {
      expect(result[field]).toEqual([])
    }
  })

  test("returns an empty valid ProcessingResult for a PDF with no parsed blocks", async () => {
    const pdf = await PDFDocument.create()
    pdf.addPage([300, 300])
    const pdfBytes = await pdf.save()

    const result = await chunkByOCRFromBuffer(
      Buffer.from(pdfBytes),
      "scan.pdf",
      "doc-empty-pdf",
    )

    // Downstream consumers rely on these array fields being present.
    expect(Array.isArray(result.chunks)).toBe(true)
    expect(result.chunks).toEqual([])
    expect(Array.isArray(result.chunks_pos)).toBe(true)
    expect(result.chunks_pos).toEqual([])
    expect(Array.isArray(result.image_chunks)).toBe(true)
    expect(result.image_chunks).toEqual([])
    expect(result.chunks_map).toEqual([])
    expect(result.image_chunks_map).toEqual([])
  })
})
