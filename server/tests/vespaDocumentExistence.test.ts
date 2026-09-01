import { describe, expect, test, mock, beforeAll, afterAll } from "bun:test"

const mockPinoLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockPinoLogger,
}
mock.module("../logger", () => ({
  getLogger: () => mockPinoLogger,
}))

const { default: VespaClient } = await import("@/search/vespaClient")

describe("VespaClient existing document existence checks", () => {
  let client: any
  beforeAll(() => {
    client = new VespaClient()
    global.setTimeout = mock((fn: any) => {
      fn()
      return 0 as any
    }) as any
  })
  afterAll(() => mock.restore())

  test("reports which docIds exist and which are missing", async () => {
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            root: {
              children: [
                { fields: { docId: "doc-1", updatedAt: 100 } },
                { fields: { docId: "doc-2", updatedAt: 200 } },
              ],
            },
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await client.ifDocumentsExist(["doc-1", "doc-2", "doc-missing"])

    expect(result["doc-1"]).toEqual({ exists: true, updatedAt: 100 })
    expect(result["doc-2"]).toEqual({ exists: true, updatedAt: 200 })
    expect(result["doc-missing"]).toEqual({ exists: false, updatedAt: null })
  })

  test("throws when the existence query request fails", async () => {
    global.fetch = mock(() =>
      Promise.resolve(new Response("server error", { status: 500 })),
    )

    let threw = false
    try {
      await client.ifDocumentsExist(["doc-1"])
    } catch (_e) {
      threw = true
    }
    expect(threw).toBe(true)
  })
})
