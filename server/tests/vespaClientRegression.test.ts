import {
  describe,
  expect,
  test,
  beforeAll,
  mock,
  afterAll,
} from "bun:test"
import config from "@/config"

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

describe("VespaClient.search regression", () => {
  let vespaClient: any
  const mockPayload = {
    yql: "select * from sources * where true",
    query: "What is Vespa?",
    hits: 10,
  }

  beforeAll(() => {
    vespaClient = new VespaClient()
  })

  afterAll(() => {
    mock.restore()
  })

  test("search returns the result from the endpoint on first attempt", async () => {
    const mockResponse = {
      root: {
        fields: { totalCount: 1 },
      },
    }

    global.fetch = mock(() =>
      Promise.resolve(
        new Response(JSON.stringify(mockResponse), { status: 200 }),
      ),
    )

    const result = await vespaClient.search(mockPayload)

    expect(result).toEqual(mockResponse)
    expect(global.fetch).toHaveBeenCalledTimes(1)
  })

  test("search succeeds after a transient server failure", async () => {
    const mockResponse = {
      root: {
        fields: { totalCount: 2 },
      },
    }

    global.fetch = mock()
      .mockImplementationOnce(() =>
        Promise.resolve(new Response("Server Error", { status: 500 })),
      )
      .mockImplementationOnce(() =>
        Promise.resolve(
          new Response(JSON.stringify(mockResponse), { status: 200 }),
        ),
      )

    global.setTimeout = mock((fn: () => void) => {
      fn()
      return 0 as any
    })

    const result = await vespaClient.search(mockPayload)

    expect(result).toEqual(mockResponse)
    expect(global.fetch).toHaveBeenCalledTimes(2)
  })
})
