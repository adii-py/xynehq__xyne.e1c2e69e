import { describe, expect, test } from "bun:test"
import { PDFDocument, StandardFonts } from "pdf-lib"
import { extractTextAndImagesWithChunksFromPDF } from "@/pdfChunks"

function pageText(prefix: string): string {
  return Array.from(
    { length: 40 },
    (_, i) => `${prefix} sentence number ${i} with some words for length.`,
  ).join(" ")
}

async function makeMultiPagePdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const helv = await doc.embedFont(StandardFonts.Helvetica)
  for (let p = 1; p <= 3; p++) {
    const page = doc.addPage([600, 800])
    page.drawText(pageText(`PAGE${p}`), {
      x: 50,
      y: 750,
      size: 12,
      font: helv,
      maxWidth: 500,
    })
  }
  const bytes = await doc.save()
  return new Uint8Array(bytes)
}

describe("pdfjs chunk page number metadata", () => {
  test("produces a text chunk map aligned with text chunks", async () => {
    const data = await makeMultiPagePdf()
    const res = await extractTextAndImagesWithChunksFromPDF(data, "doc-1", false)

    expect(res.text_chunks.length).toBeGreaterThan(1)
    expect(res.text_chunks_map).toBeDefined()
    expect(res.text_chunks_map.length).toBe(res.text_chunks.length)
  })

  test("each text chunk records a non-empty page number range", async () => {
    const data = await makeMultiPagePdf()
    const res = await extractTextAndImagesWithChunksFromPDF(data, "doc-2", false)

    for (const meta of res.text_chunks_map) {
      expect(meta.page_numbers).toBeDefined()
      expect(Array.isArray(meta.page_numbers)).toBe(true)
      expect(meta.page_numbers.length).toBeGreaterThan(0)
      for (const p of meta.page_numbers) {
        expect(p).toBeGreaterThan(0)
        expect(Number.isInteger(p)).toBe(true)
      }
      expect(meta.block_labels).toContain("text")
    }
  })

  test("chunks on the first page reference page one", async () => {
    const data = await makeMultiPagePdf()
    const res = await extractTextAndImagesWithChunksFromPDF(data, "doc-3", false)

    const firstPageChunk = res.text_chunks_map.find((meta, i) =>
      res.text_chunks[i].includes("PAGE1"),
    )
    expect(firstPageChunk).toBeDefined()
    expect(firstPageChunk!.page_numbers).toContain(1)
  })

  test("chunks on a later page reference that page number", async () => {
    const data = await makeMultiPagePdf()
    const res = await extractTextAndImagesWithChunksFromPDF(data, "doc-4", false)

    const pageThreeChunk = res.text_chunks_map.find((meta, i) =>
      res.text_chunks[i].includes("PAGE3"),
    )
    expect(pageThreeChunk).toBeDefined()
    expect(pageThreeChunk!.page_numbers).toContain(3)
  })

  test("chunk_index records the sequential global chunk position", async () => {
    const data = await makeMultiPagePdf()
    const res = await extractTextAndImagesWithChunksFromPDF(data, "doc-5", false)

    expect(res.text_chunks_map[0].chunk_index).toBe(0)
    for (let i = 1; i < res.text_chunks_map.length; i++) {
      expect(res.text_chunks_map[i].chunk_index).toBe(
        res.text_chunks_map[i - 1].chunk_index + 1,
      )
    }
  })
})
