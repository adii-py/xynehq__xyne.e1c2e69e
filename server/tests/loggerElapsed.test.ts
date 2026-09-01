import { describe, expect, test, mock, beforeEach } from "bun:test"

const logCalls: { level: string; payload: Record<string, unknown>; msg: string }[] = []

const mockLogger = {
  info: mock((payload: Record<string, unknown>, msg: string) => {
    logCalls.push({ level: "info", payload, msg })
  }),
  error: mock((payload: Record<string, unknown>, msg: string) => {
    logCalls.push({ level: "error", payload, msg })
  }),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockLogger,
}

mock.module("pino", () => ({
  pino: () => mockLogger,
}))

const { LogMiddleware } = await import("@/logger")

function makeContext(initialRes: Record<string, unknown>) {
  const store = new Map<string, unknown>()
  const raw = new Request("http://localhost/api/v1/search?prompt=query", {
    method: "POST",
  })

  const c = {
    req: {
      method: "POST",
      raw,
      query: (k: string) => new URLSearchParams("prompt=query").get(k),
    },
    res: { ...initialRes },
    set: (k: string, v: unknown) => store.set(k, v),
    get: (k: string) => store.get(k),
  }
  return c as any
}

const responsePayloads = () =>
  logCalls
    .filter((c) => c.payload.response != null)
    .map((c) => c.payload.response as Record<string, unknown>)

describe("LogMiddleware elapsed timing", () => {
  beforeEach(() => {
    logCalls.length = 0
    mockLogger.info.mockClear()
    mockLogger.error.mockClear()
  })

  test("includes an elapsed field on successful responses", async () => {
    const c = makeContext({ ok: true, status: 200, body: null })
    const middleware = LogMiddleware("Server" as never)
    await middleware(c, async () => {
      c.res = { ok: true, status: 200, body: null }
    })

    const payloads = responsePayloads()
    const completed = payloads.find(
      (p) => p.status === 200 && p.ok === "true",
    )
    expect(completed).toBeDefined()
    expect(completed!.elapsed).toBeDefined()
    expect(typeof completed!.elapsed).toBe("string")
    expect(completed!.elapsed).toMatch(/\d/)
  })

  test("includes an elapsed field on error responses", async () => {
    const c = makeContext({ ok: false, status: 500, body: "boom" })
    const middleware = LogMiddleware("Server" as never)
    await middleware(c, async () => {
      c.res = { ok: false, status: 500, body: "boom" }
    })

    const payloads = responsePayloads()
    const error = payloads.find((p) => p.status === 500)
    expect(error).toBeDefined()
    expect(error!.elapsed).toBeDefined()
    expect(typeof error!.elapsed).toBe("string")
    expect(error!.elapsed).toMatch(/\d/)
  })

  test("includes an elapsed field on redirected responses", async () => {
    const c = makeContext({ ok: false, status: 302, body: null })
    const middleware = LogMiddleware("Server" as never)
    await middleware(c, async () => {
      c.res = { ok: false, status: 302, body: null }
    })

    const payloads = responsePayloads()
    const redirect = payloads.find((p) => p.status === 302)
    expect(redirect).toBeDefined()
    expect(redirect!.elapsed).toBeDefined()
    expect(typeof redirect!.elapsed).toBe("string")
    expect(redirect!.elapsed).toMatch(/\d/)
  })
})
