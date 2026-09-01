import {
  describe,
  expect,
  test,
  mock,
  afterEach,
} from "bun:test"

const mockPinoLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockPinoLogger,
}
mock.module("../logger", () => ({
  getLogger: () => mockPinoLogger,
  LogMiddleware: () => {
    return async (c: any, next: () => any) => {
      await next()
    }
  },
}))

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

async function loadSearchModule() {
  return await import(
    `@/search/vespa?dataSourceFilesPagination=${Date.now()}-${Math.random()}`
  )
}

function makeChild(index: number): Record<string, unknown> {
  return {
    id: `child-${index}`,
    relevance: 1,
    source: "datasource_file",
    fields: {
      docId: `doc-${index}`,
      fileName: `file-${index}.txt`,
      dataSourceName: "assets",
      uploadedBy: "owner@example.com",
    },
  }
}

// Simulates a Vespa backend that reports a total count via the count summary
// and returns up to `cap` children per individual search query. A caller that
// fetches with a single oversized query therefore only ever sees `cap` files,
// while a caller that pages through using offsets collects every file.
function buildFetchMock(
  totalCount: number,
  cap: number,
): (url: string, init?: { body?: string }) => Promise<Response> {
  return async (_url: string, init?: { body?: string }) => {
    const body = JSON.parse(init?.body ?? "{}")
    if (body["presentation.summary"] === "count") {
      return new Response(
        JSON.stringify({ root: { fields: { totalCount } } }),
        { status: 200 },
      )
    }
    const hits = Math.min(body.hits ?? 0, cap)
    const offset = body.offset ?? 0
    const children: Array<Record<string, unknown>> = []
    for (let i = 0; i < hits; i++) {
      children.push(makeChild(offset + i))
    }
    return new Response(JSON.stringify({ root: { children } }), {
      status: 200,
    })
  }
}

describe("fetchAllDataSourceFilesByName", () => {
  afterEach(() => {
    mock.restore()
  })

  test("returns every file across all pages when the list is large", async () => {
    const { fetchAllDataSourceFilesByName } = await loadSearchModule()
    const totalCount = 1000
    const cap = 400

    global.fetch = mock(buildFetchMock(totalCount, cap))

    const result = await fetchAllDataSourceFilesByName(
      "assets",
      "owner@example.com",
    )

    // A single query is capped at `cap` files; only by paginating does the
    // caller collect the entire list.
    expect(result).not.toBeNull()
    expect(result!.length).toBe(totalCount)

    const docIds = result!.map((child) => child.fields.docId)
    expect(new Set(docIds).size).toBe(totalCount)
    expect(docIds[0]).toBe("doc-0")
    expect(docIds[399]).toBe("doc-399")
    expect(docIds[400]).toBe("doc-400")
    expect(docIds[999]).toBe("doc-999")
  })

  test("returns an empty result when the data source has no files", async () => {
    const { fetchAllDataSourceFilesByName } = await loadSearchModule()
    global.fetch = mock(buildFetchMock(0, 400))

    const result = await fetchAllDataSourceFilesByName(
      "empty",
      "owner@example.com",
    )

    const isEmpty =
      result === null || (Array.isArray(result) && result.length === 0)
    expect(isEmpty).toBe(true)
  })

  test("returns exactly the count when the last page is partial", async () => {
    const { fetchAllDataSourceFilesByName } = await loadSearchModule()
    const totalCount = 850
    const cap = 400

    global.fetch = mock(buildFetchMock(totalCount, cap))

    const result = await fetchAllDataSourceFilesByName(
      "assets",
      "owner@example.com",
    )

    expect(result).not.toBeNull()
    // 850 is not a multiple of the page size (400): 400 + 400 + 50.
    expect(result!.length).toBe(totalCount)
    expect(result![849].fields.docId).toBe("doc-849")
  })

  test("throws when the total file count cannot be fetched", async () => {
    const { fetchAllDataSourceFilesByName } = await loadSearchModule()
    // @ts-ignore - collapse backoff so the failing count query gives up quickly
    global.setTimeout = mock((fn: () => void) => {
      fn()
      return 0 as any
    })
    global.fetch = mock(async () => {
      throw new Error("vespa unreachable")
    })

    let rejected = false
    try {
      await fetchAllDataSourceFilesByName("assets", "owner@example.com")
    } catch {
      rejected = true
    }
    // The function must have issued the count search and then fail loudly
    // rather than returning partial or empty results.
    expect(global.fetch).toHaveBeenCalled()
    expect(rejected).toBe(true)
  })
})
