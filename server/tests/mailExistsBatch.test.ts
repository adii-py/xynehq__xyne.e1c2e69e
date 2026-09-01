import {
  describe,
  expect,
  test,
  beforeAll,
  mock,
  afterAll,
} from "bun:test"

// mocking at top before importing vespaClient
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

describe("VespaClient.ifMailDocumentsExist", () => {
  let vespaClient: any

  beforeAll(() => {
    vespaClient = new VespaClient()
  })

  afterAll(() => {
    mock.restore()
  })

  test("reports exists true for returned mail ids and false for missing ones", async () => {
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            root: {
              children: [
                {
                  fields: {
                    docId: "d1",
                    mailId: "mail-1",
                    updatedAt: 123,
                    userMap: { "user@example.com": "d1" },
                  },
                },
              ],
            },
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await vespaClient.ifMailDocumentsExist([
      "mail-1",
      "mail-2",
    ])

    expect(result["mail-1"].exists).toBe(true)
    expect(result["mail-1"].docId).toBe("d1")
    expect(result["mail-1"].updatedAt).toBe(123)
    expect(result["mail-2"].exists).toBe(false)
    expect(result["mail-2"].docId).toBe("")
  })

  test("reports exists false when no mail ids are found", async () => {
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            root: { children: [] },
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await vespaClient.ifMailDocumentsExist([
      "mail-a",
      "mail-b",
    ])

    expect(result["mail-a"].exists).toBe(false)
    expect(result["mail-b"].exists).toBe(false)
    expect(result["mail-a"].updatedAt).toBeNull()
  })

  test("matches mail ids wrapped in angle brackets", async () => {
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            root: {
              children: [
                {
                  fields: {
                    docId: "d1",
                    mailId: "plain-id",
                    updatedAt: 456,
                    userMap: {},
                  },
                },
              ],
            },
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await vespaClient.ifMailDocumentsExist(["<plain-id>"])

    expect(result["<plain-id>"].exists).toBe(true)
    expect(result["<plain-id>"].docId).toBe("d1")
  })
})
