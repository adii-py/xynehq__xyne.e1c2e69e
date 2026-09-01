import { describe, expect, test, mock, beforeAll } from "bun:test"
import { Hono } from "hono"
import { Subsystem } from "@/types"

const mockLogger = { error: mock(() => {}), info: mock(() => {}) }

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  LogMiddleware: () => async (c: any, next: any) => next(),
  Subsystem,
}))

describe("proxy profile picture URL forwarding", () => {
  let app: Hono

  beforeAll(async () => {
    const { ProxyUrl } = await import("@/api/proxy")
    app = new Hono()
    app.get("/proxy/:url", ProxyUrl)
  })

  test("forwards valid Google profile picture URLs", async () => {
    globalThis.fetch = mock(() =>
      Promise.resolve(
        new Response("image-bytes", {
          status: 200,
          headers: { "Content-Type": "image/jpeg" },
        }),
      ),
    ) as any
    const res = await app.request(
      "/proxy/https%3A%2F%2Flh3.googleusercontent.com%2Fa%2Fabc123",
    )
    expect(res.status).toBe(200)
    expect(res.headers.get("Content-Type")).toBe("image/jpeg")
  })

  test("returns 502 when the upstream profile image request fails", async () => {
    globalThis.fetch = mock(() =>
      Promise.resolve(new Response("not found", { status: 404 })),
    ) as any
    const res = await app.request(
      "/proxy/https%3A%2F%2Flh3.googleusercontent.com%2Fa%2Fmissing",
    )
    expect(res.status).toBe(502)
  })
})
