import {
  describe,
  expect,
  test,
  beforeAll,
  mock,
  afterAll,
} from "bun:test"

// Mock logger before importing the Vespa client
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

// The existence check helper may be exposed under different names across
// implementations; select whichever method is present at runtime.
const existenceMethod = (client: any) =>
  (client.ifDocumentsExist ?? client.isDocumentExist).bind(client)

describe("VespaClient document existence check", () => {
  let vespaClient: any

  beforeAll(() => {
    vespaClient = new VespaClient()
  })

  afterAll(() => {
    mock.restore()
  })

  test("reports the updatedAt timestamp for documents that already exist", async () => {
    const docIds = ["doc-1", "doc-2"]
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            root: {
              children: [
                { fields: { docId: "doc-1", updatedAt: 1700000000000 } },
                { fields: { docId: "doc-2", updatedAt: 1700000001000 } },
              ],
            },
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await existenceMethod(vespaClient)(docIds)

    expect(result["doc-1"]).toEqual({
      exists: true,
      updatedAt: 1700000000000,
    })
    expect(result["doc-2"]).toEqual({
      exists: true,
      updatedAt: 1700000001000,
    })
  })

  test("reports documents that do not exist with a null updatedAt", async () => {
    const docIds = ["missing-1", "missing-2"]
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(JSON.stringify({ root: { children: [] } }), {
          status: 200,
        }),
      ),
    )

    const result = await existenceMethod(vespaClient)(docIds)

    expect(result["missing-1"]).toEqual({ exists: false, updatedAt: null })
    expect(result["missing-2"]).toEqual({ exists: false, updatedAt: null })
  })

  test("returns a null updatedAt when an existing document lacks the field", async () => {
    const docIds = ["doc-no-ts"]
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            root: {
              children: [{ fields: { docId: "doc-no-ts" } }],
            },
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await existenceMethod(vespaClient)(docIds)

    expect(result["doc-no-ts"]).toEqual({ exists: true, updatedAt: null })
  })
})
