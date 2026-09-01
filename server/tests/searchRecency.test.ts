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

// Captures the JSON payload that searchVespa sends to the Vespa query endpoint.
// The recency decay rate is surfaced as the `input.query(recency_decay_rate)`
// key within that payload.
describe("searchVespa recency for search results", () => {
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

  test("forwards an explicit recencyDecayRate to the Vespa query", async () => {
    await searchVespa("quarterly revenue report", "user@example.com", null, null, {
      recencyDecayRate: 0.08,
    })

    expect(capturedBody?.["input.query(recency_decay_rate)"]).toBe(0.08)
  })

  test("applies a default recencyDecayRate when none is provided", async () => {
    await searchVespa("quarterly revenue report", "user@example.com", null, null, {})

    const decayRate = capturedBody?.["input.query(recency_decay_rate)"]
    expect(typeof decayRate).toBe("number")
    expect(decayRate).toBeGreaterThan(0)
  })
})
