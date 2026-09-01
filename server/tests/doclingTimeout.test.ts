import { describe, expect, test, mock, beforeEach, afterEach } from "bun:test"

// Keep the retry backoff negligible so the retry loop is fast and deterministic.
process.env.DOCLING_RETRY_DELAY_MS = "0"

const { chunkByDoclingFromBuffer } = await import("@/lib/chunkByDocling")

const validResponse = {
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
  toc: { entries: [] },
  chunks: [{ text: "Hello world", headings: [], page_numbers: [1] }],
  image_chunks: [],
  images: {},
}

const originalFetch = global.fetch

function abortError(): Error {
  return new DOMException("This operation was aborted", "AbortError")
}

/**
 * A fetch mock that simulates a docling service where /process POSTs time out
 * (reject with AbortError) on the first attempt(s) and /status/{docId} reports a
 * controllable processing state. Records the URLs hit.
 */
function makeMock(statusState: string | null, jsonBody: unknown) {
  const processUrls: string[] = []
  const statusUrls: string[] = []
  const fetchMock = mock(async (input: any, init?: any) => {
    const url = typeof input === "string" ? input : input.url
    if (url.includes("/process")) {
      if (processUrls.length === 0) {
        processUrls.push(url)
        throw abortError()
      }
      processUrls.push(url)
      return new Response(JSON.stringify(jsonBody), { status: 200 })
    }
    if (url.includes("/status/")) {
      statusUrls.push(url)
      if (statusState === null) {
        return new Response(null, { status: 404 })
      }
      return new Response(
        JSON.stringify({ doc_id: "doc1", state: statusState }),
        { status: 200 },
      )
    }
    return new Response(null, { status: 500 })
  })
  return { fetchMock, getProcessUrls: () => processUrls, getStatusUrls: () => statusUrls }
}

describe("docling POST timeout /status check", () => {
  beforeEach(() => {
    process.env.DOCLING_RETRY_DELAY_MS = "0"
  })

  afterEach(() => {
    global.fetch = originalFetch
    mock.restore()
  })

  test("on POST timeout, checks /status once before retrying and still succeeds", async () => {
    const { fetchMock, getProcessUrls, getStatusUrls } = makeMock("done", validResponse)
    global.fetch = fetchMock as unknown as typeof fetch

    const result = await chunkByDoclingFromBuffer(
      Buffer.from("pdf"),
      "test.pdf",
      "doc1",
      { timeoutMs: 100000 },
    )

    expect(result.chunks).toEqual(["Hello world"])
    // First POST timed out -> one /status check -> second POST succeeded.
    expect(getProcessUrls().length).toBe(2)
    expect(getStatusUrls().length).toBe(1)
    expect(getStatusUrls()[0]).toContain("/status/doc1")
  })

  test("on POST timeout, retries with bumped timeout several times when /status says done", async () => {
    let processCalls = 0
    const statusUrls: string[] = []
    const fetchMock = mock(async (input: any) => {
      const url = typeof input === "string" ? input : input.url
      if (url.includes("/process")) {
        processCalls += 1
        throw abortError()
      }
      if (url.includes("/status/")) {
        statusUrls.push(url)
        return new Response(JSON.stringify({ doc_id: "doc1", state: "done" }), { status: 200 })
      }
      return new Response(null, { status: 500 })
    })
    global.fetch = fetchMock as unknown as typeof fetch

    await expect(
      chunkByDoclingFromBuffer(Buffer.from("pdf"), "test.pdf", "doc1", {
        timeoutMs: 100000,
      }),
    ).rejects.toThrow()

    // Every timed-out attempt triggers exactly one /status check.
    expect(processCalls).toBeGreaterThanOrEqual(3)
    expect(statusUrls.length).toBe(processCalls)
    for (const u of statusUrls) {
      expect(u).toContain("/status/doc1")
    }
  })

  test("on POST timeout with /status failed, still retries and checks status once per attempt", async () => {
    let processCalls = 0
    const statusUrls: string[] = []
    const fetchMock = mock(async (input: any) => {
      const url = typeof input === "string" ? input : input.url
      if (url.includes("/process")) {
        processCalls += 1
        throw abortError()
      }
      if (url.includes("/status/")) {
        statusUrls.push(url)
        return new Response(
          JSON.stringify({ doc_id: "doc1", state: "failed", error: "boom" }),
          { status: 200 },
        )
      }
      return new Response(null, { status: 500 })
    })
    global.fetch = fetchMock as unknown as typeof fetch

    await expect(
      chunkByDoclingFromBuffer(Buffer.from("pdf"), "test.pdf", "doc1", {
        timeoutMs: 100000,
      }),
    ).rejects.toThrow()

    expect(processCalls).toBeGreaterThanOrEqual(3)
    expect(statusUrls.length).toBe(processCalls)
  })

  test("on POST timeout with unreachable /status, still retries", async () => {
    const { fetchMock, getProcessUrls, getStatusUrls } = makeMock(null, validResponse)
    global.fetch = fetchMock as unknown as typeof fetch

    // First POST times out, /status is missing (404 -> null), second POST succeeds.
    const result = await chunkByDoclingFromBuffer(
      Buffer.from("pdf"),
      "test.pdf",
      "doc1",
      { timeoutMs: 100000 },
    )
    expect(result.chunks).toEqual(["Hello world"])
    expect(getProcessUrls().length).toBe(2)
    expect(getStatusUrls().length).toBe(1)
  })
})
