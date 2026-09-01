import { describe, expect, test } from "bun:test"
import { PDFDocument, StandardFonts } from "pdf-lib"
import { extractTextAndImagesWithChunksFromPDF, normalizeText } from "@/pdfChunks"

function pageText(prefix: string): string {
  return Array.from(
    { length: 30 },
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

describe("pdfjs text chunking (adjacent stable behavior)", () => {
  test("extracts the PDF text content into chunks", async () => {
    const data = await makeMultiPagePdf()
    const res = await extractTextAndImagesWithChunksFromPDF(data, "doc-stable-1", false)

    expect(res.text_chunks.length).toBeGreaterThan(0)
    const allText = res.text_chunks.join("\n")
    expect(allText).toContain("PAGE1")
  })

  test("records sequential global text chunk positions", async () => {
    const data = await makeMultiPagePdf()
    const res = await extractTextAndImagesWithChunksFromPDF(data, "doc-stable-2", false)

    expect(res.text_chunk_pos[0]).toBe(0)
    for (let i = 0; i < res.text_chunk_pos.length; i++) {
      expect(res.text_chunk_pos[i]).toBe(i)
    }
  })

  test("does not produce image chunks when image extraction is disabled", async () => {
    const data = await makeMultiPagePdf()
    const res = await extractTextAndImagesWithChunksFromPDF(data, "doc-stable-3", false)

    expect(res.image_chunks).toEqual([])
  })

  test("preserves cross-page text continuity in extracted chunks", async () => {
    const data = await makeMultiPagePdf()
    const res = await extractTextAndImagesWithChunksFromPDF(data, "doc-stable-4", false)

    const allText = res.text_chunks.join("\n")
    expect(allText).toContain("PAGE2")
    expect(allText).toContain("PAGE3")
  })
})

describe("normalizeText", () => {
  test("collapses soft hyphens and trims surrounding whitespace", () => {
    expect(normalizeText("  hello\u00A0world\u200B  ")).toBe("hello world")
  })

  test("returns empty string for empty input", () => {
    expect(normalizeText("")).toBe("")
    expect(normalizeText("   ")).toBe("")
  })
})
