import { describe, expect, test, mock, afterEach } from "bun:test"

// Keep retries fast and deterministic.
process.env.DOCLING_RETRY_DELAY_MS = "0"

const { chunkByDoclingFromBuffer } = await import("@/lib/chunkByDocling")

const originalFetch = global.fetch

function makeValidResponse(chunks: unknown[], toc: unknown = []) {
  return {
    metadata: {
      doc_id: "doc1",
      filename: "test.pdf",
      num_pages: 2,
      num_images: 0,
      processing_time: 1.5,
      has_toc: false,
      vlm: {
        enabled: false,
        preset: null,
        model: null,
        tables_replaced: 0,
        pictures_replaced: 0,
        scanned_pages_ocrd: 0,
      },
    },
    toc: { entries: toc },
    chunks,
    image_chunks: [],
    images: {},
  }
}

afterEach(() => {
  global.fetch = originalFetch
  mock.restore()
})

describe("docling processing (stable behavior)", () => {
  test("successfully parses a docling response and transforms chunks", async () => {
    const response = makeValidResponse([
      {
        text: "Alpha paragraph",
        headings: ["Section A"],
        page_numbers: [1],
      },
      {
        text: "Beta paragraph",
        headings: [],
        page_numbers: [2],
      },
    ])
    global.fetch = mock(() =>
      Promise.resolve(new Response(JSON.stringify(response), { status: 200 })),
    ) as unknown as typeof fetch

    const result = await chunkByDoclingFromBuffer(
      Buffer.from("%PDF-test"),
      "report.pdf",
      "doc1",
      { timeoutMs: 100000 },
    )

    expect(result.processingMethod).toBe("docling")
    // Page numbers are normalized from docling's 1-based to 0-based.
    expect(result.chunks).toEqual(["Alpha paragraph", "Beta paragraph"])
    expect(result.chunks_map[0].page_numbers).toEqual([0])
    expect(result.chunks_map[1].page_numbers).toEqual([1])
    expect(result.chunks_map[0].block_labels).toEqual(["heading: Section A"])
    expect(result.chunks_map[1].block_labels).toEqual([])
  })

  test("retries and succeeds when the service returns a transient HTTP 500", async () => {
    const response = makeValidResponse([{ text: "Recovered", headings: [], page_numbers: [1] }])
    const fetchMock = mock()
      .mockImplementationOnce(() =>
        Promise.resolve(new Response("Server Error", { status: 500 })),
      )
      .mockImplementationOnce(() =>
        Promise.resolve(new Response(JSON.stringify(response), { status: 200 })),
      )
    global.fetch = fetchMock as unknown as typeof fetch

    const result = await chunkByDoclingFromBuffer(
      Buffer.from("%PDF-test"),
      "report.pdf",
      "doc1",
      { timeoutMs: 100000 },
    )

    expect(result.chunks).toEqual(["Recovered"])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  test("keeps image chunks that carry VLM descriptions", async () => {
    const response = {
      metadata: {
        doc_id: "doc1",
        filename: "test.pdf",
        num_pages: 1,
        num_images: 0,
        processing_time: 1,
        has_toc: false,
        vlm: {
          enabled: false,
          preset: null,
          model: null,
          tables_replaced: 0,
          pictures_replaced: 0,
          scanned_pages_ocrd: 0,
        },
      },
      toc: { entries: [] },
      chunks: [],
      image_chunks: [
        { text: "A bar chart", page_number: 1, bbox: { l: 1, t: 2, r: 3, b: 4 } },
      ],
      images: {},
    }
    global.fetch = mock(() =>
      Promise.resolve(new Response(JSON.stringify(response), { status: 200 })),
    ) as unknown as typeof fetch

    const result = await chunkByDoclingFromBuffer(
      Buffer.from("%PDF-test"),
      "report.pdf",
      "doc1",
      { timeoutMs: 100000 },
    )

    expect(result.image_chunks).toEqual(["A bar chart"])
    expect(result.image_chunks_map[0].page_numbers).toEqual([0])
    expect(result.image_chunks_map[0].block_labels).toEqual(["image"])
  })
})
