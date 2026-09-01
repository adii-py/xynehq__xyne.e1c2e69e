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

const { LogMiddleware, getLogger } = await import("@/logger")

function makeContext(initialRes: Record<string, unknown>, query = "prompt=query") {
  const store = new Map<string, unknown>()
  const raw = new Request("http://localhost/api/v1/chat?query=hello", {
    method: "POST",
  })

  const c = {
    req: {
      method: "POST",
      raw,
      query: (k: string) => new URLSearchParams(query).get(k),
    },
    res: { ...initialRes },
    set: (k: string, v: unknown) => store.set(k, v),
    get: (k: string) => store.get(k),
  }
  return c as any
}

describe("LogMiddleware request logging", () => {
  beforeEach(() => {
    logCalls.length = 0
  })

  test("logs an incoming request with method and path", async () => {
    const c = makeContext({ ok: true, status: 200, body: null }, "prompt=hello")
    const middleware = LogMiddleware("Server" as never)
    await middleware(c, async () => {
      c.res = { ok: true, status: 200, body: null }
    })

    const incoming = logCalls.find((c) => c.msg === "Incoming request")
    expect(incoming).toBeDefined()
    expect(incoming!.payload.request).toEqual({
      method: "POST",
      path: "/api/v1/chat",
    })
  })

  test("includes the query string in the incoming request log", async () => {
    const c = makeContext({ ok: true, status: 200, body: null }, "prompt=hello")
    const middleware = LogMiddleware("Server" as never)
    await middleware(c, async () => {
      c.res = { ok: true, status: 200, body: null }
    })

    const incoming = logCalls.find((c) => c.msg === "Incoming request")
    expect(incoming!.payload.query).toBe("hello")
  })

  test("logs response status and ok flag for completed requests", async () => {
    const c = makeContext({ ok: true, status: 200, body: null })
    const middleware = LogMiddleware("Server" as never)
    await middleware(c, async () => {
      c.res = { ok: true, status: 201, body: { data: "ok" } }
    })

    const responseLog = logCalls.filter((c) => c.payload.response != null)
    const completed = responseLog.find((r) => r.msg === "Request completed")
    expect(completed).toBeDefined()
    expect(completed!.payload.response.status).toBe(201)
    expect(completed!.payload.response.ok).toBe("true")
  })

  test("logs error responses with the error body", async () => {
    const c = makeContext({ ok: false, status: 500, body: "internal boom" })
    const middleware = LogMiddleware("Server" as never)
    await middleware(c, async () => {
      c.res = { ok: false, status: 500, body: "internal boom" }
    })

    const errorLog = logCalls.find((c) => c.msg === "Request Error")
    expect(errorLog).toBeDefined()
    expect(errorLog!.level).toBe("error")
    expect(errorLog!.payload.response.status).toBe(500)
    expect(errorLog!.payload.response.err).toBe("internal boom")
  })

  test("logs redirected responses", async () => {
    const c = makeContext({ ok: false, status: 302, body: null })
    const middleware = LogMiddleware("Server" as never)
    await middleware(c, async () => {
      c.res = { ok: false, status: 302, body: null }
    })

    const redirectLog = logCalls.find((c) => c.msg === "Request redirected")
    expect(redirectLog).toBeDefined()
    expect(redirectLog!.level).toBe("info")
    expect(redirectLog!.payload.response.status).toBe(302)
  })
})

describe("getLogger", () => {
  test("returns a pino Logger with expected methods", () => {
    const logger = getLogger("Server" as never)
    expect(typeof logger.info).toBe("function")
    expect(typeof logger.error).toBe("function")
    expect(typeof logger.warn).toBe("function")
    expect(typeof logger.debug).toBe("function")
  })
})
