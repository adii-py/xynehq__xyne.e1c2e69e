import {
  describe,
  expect,
  test,
  beforeAll,
  mock,
  afterAll,
} from "bun:test"

// Mock logger before importing the modules under test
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

const { default: VespaClient } = await import("@/search/vespaClient")
const { GetDocumentsByDocIds } = await import("@/search/vespa")

class MockSpan {
  attributes: Record<string, string | number | boolean | null> = {}
  setAttribute(
    key: string,
    value: string | number | boolean | null,
  ): this {
    this.attributes[key] = value
    return this
  }
}

describe("chat trace for @ and links flow", () => {
  let vespaClient: any
  const mockResponse = { root: { children: [] } }

  beforeAll(() => {
    vespaClient = new VespaClient()
  })

  afterAll(() => {
    mock.restore()
  })

  test("records vespaPayload trace attribute when fetching docs by id", async () => {
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(JSON.stringify(mockResponse), { status: 200 }),
      ),
    )
    const span = new MockSpan()
    await vespaClient.getDocumentsByOnlyDocIds({
      docIds: ["doc-1", "doc-2"],
      generateAnswerSpan: span,
    })

    expect(span.attributes["vespaPayload"]).toBeDefined()
    const payload = JSON.parse(span.attributes["vespaPayload"] as string)
    expect(payload.hits).toBe(2)
    expect(payload.maxHits).toBe(2)
    expect(payload.yql).toContain("doc-1")
    expect(payload.yql).toContain("doc-2")
  })

  test("GetDocumentsByDocIds propagates the span to the client", async () => {
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(JSON.stringify(mockResponse), { status: 200 }),
      ),
    )
    const span = new MockSpan()
    await GetDocumentsByDocIds(["doc-1", "doc-2"], span as any)

    expect(span.attributes["vespaPayload"]).toBeDefined()
    const payload = JSON.parse(span.attributes["vespaPayload"] as string)
    expect(payload.hits).toBe(2)
    expect(payload.yql).toContain("doc-1")
  })

  test("records vespaPayload trace attribute for an empty doc-id list", async () => {
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(JSON.stringify(mockResponse), { status: 200 }),
      ),
    )
    const span = new MockSpan()
    await vespaClient.getDocumentsByOnlyDocIds({
      docIds: [],
      generateAnswerSpan: span,
    })

    expect(span.attributes["vespaPayload"]).toBeDefined()
    const payload = JSON.parse(span.attributes["vespaPayload"] as string)
    expect(payload.hits).toBe(0)
    expect(payload.maxHits).toBe(0)
  })
})
