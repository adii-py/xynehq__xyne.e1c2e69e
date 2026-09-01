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

describe("VespaClient.ifMailDocExist", () => {
  let vespaClient: any

  beforeAll(() => {
    vespaClient = new VespaClient()
  })

  afterAll(() => {
    mock.restore()
  })

  test("returns true when a matching mail document is found", async () => {
    global.fetch = mock(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            root: { children: [{ id: "doc1" }] },
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await vespaClient.ifMailDocExist(
      "user@example.com",
      "mail-123",
    )

    expect(result).toBe(true)
    expect(global.fetch).toHaveBeenCalledTimes(1)
  })

  test("returns false when no matching mail document is found", async () => {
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

    const result = await vespaClient.ifMailDocExist(
      "user@example.com",
      "mail-999",
    )

    expect(result).toBe(false)
  })

  test("throws when the existence check request fails", async () => {
    global.fetch = mock(() =>
      Promise.resolve(new Response("Not Found", { status: 404 })),
    )

    expect(
      vespaClient.ifMailDocExist("user@example.com", "mail-123"),
    ).rejects.toThrow()
  })
})
