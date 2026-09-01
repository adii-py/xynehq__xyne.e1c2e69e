import { describe, expect, test, mock, beforeAll } from "bun:test"
import { Hono } from "hono"
import { Subsystem } from "@/types"

const mockLogger = { error: mock(() => {}), info: mock(() => {}) }

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  LogMiddleware: () => async (c: any, next: any) => next(),
  Subsystem,
}))

describe("profile picture proxy security", () => {
  let app: Hono

  beforeAll(async () => {
    const { ProxyUrl } = await import("@/api/proxy")
    app = new Hono()
    app.get("/proxy/:url", ProxyUrl)
  })

  test("rejects non-HTTPS profile picture URLs without fetching", async () => {
    const fetchMock = mock(() =>
      Promise.resolve(
        new Response("data", {
          status: 200,
          headers: { "Content-Type": "image/png" },
        }),
      ),
    )
    globalThis.fetch = fetchMock as any
    const res = await app.request(
      "/proxy/http%3A%2F%2Flh3.googleusercontent.com%2Fa%2Fabc",
    )
    expect(res.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test("rejects URLs from disallowed domains without fetching", async () => {
    const fetchMock = mock(() =>
      Promise.resolve(
        new Response("data", {
          status: 200,
          headers: { "Content-Type": "image/png" },
        }),
      ),
    )
    globalThis.fetch = fetchMock as any
    const res = await app.request(
      "/proxy/https%3A%2F%2Fevil.example.com%2Fsteal.png",
    )
    expect(res.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test("rejects responses with non-image content types", async () => {
    globalThis.fetch = mock(() =>
      Promise.resolve(
        new Response("<html></html>", {
          status: 200,
          headers: { "Content-Type": "text/html" },
        }),
      ),
    ) as any
    const res = await app.request(
      "/proxy/https%3A%2F%2Flh3.googleusercontent.com%2Fa%2Fpage",
    )
    expect(res.status).toBe(403)
  })
})
