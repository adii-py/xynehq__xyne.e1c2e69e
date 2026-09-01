import {
  describe,
  expect,
  test,
  mock,
  beforeAll,
  afterAll,
  beforeEach,
} from "bun:test"
import { searchVespa } from "@/search/vespa"

// Exercises the stable hybrid-search weighting (`input.query(alpha)`) that
// searchVespa has always forwarded to the Vespa query endpoint.
describe("searchVespa hybrid query weighting", () => {
  let capturedBody: Record<string, unknown> | null

  beforeAll(() => {
    global.fetch = mock((_url: unknown, options: { body?: string }) => {
      capturedBody = JSON.parse(options.body ?? "{}")
      return Promise.resolve(
        new Response(
          JSON.stringify({
            root: {
              id: "toplevel",
              relevance: 1,
              coverage: {
                coverage: 1,
                documents: 1,
                full: true,
                nodes: 1,
                results: 1,
                resultsFull: true,
              },
              children: [],
            },
          }),
          { status: 200 },
        ),
      )
    })
  })

  beforeEach(() => {
    capturedBody = null
  })

  afterAll(() => {
    mock.restore()
  })

  test("forwards an explicit alpha value to the Vespa query", async () => {
    await searchVespa("product roadmap", "user@example.com", null, null, {
      alpha: 0.7,
    })

    expect(capturedBody?.["input.query(alpha)"]).toBe(0.7)
  })

  test("uses the default alpha when none is provided", async () => {
    await searchVespa("product roadmap", "user@example.com", null, null, {})

    expect(capturedBody?.["input.query(alpha)"]).toBe(0.5)
  })
})
