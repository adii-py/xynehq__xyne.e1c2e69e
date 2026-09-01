import { describe, expect, test, mock } from "bun:test"
import { Subsystem } from "@/types"

// Capture the logger instance produced by getLogger() so we can inspect
// the exact log records the request logging middleware emits.
let mockLogger: any

// Replace pino so getLogger() returns a controllable logger while the real
// LogMiddleware implementation still runs. pino writes to stdout (I/O), which
// is the only thing being mocked here.
mock.module("pino", () => ({
  levels: { values: {} },
  pino: () => {
    mockLogger = {
      info: mock(() => {}),
      error: mock(() => {}),
      warn: mock(() => {}),
      debug: mock(() => {}),
      child: () => mockLogger,
    }
    return mockLogger
  },
}))

const { LogMiddleware } = await import("@/logger")

const makeContext = ({
  method = "GET",
  path = "/api/test",
  query = {},
  status = 200,
  body = null,
  reqRequestId,
}: any = {}) => {
  const raw = new Request(`http://localhost${path}`, { method })
  return {
    req: {
      method,
      raw,
      query: (k: string) => query[k],
      ...(reqRequestId ? { requestId: reqRequestId } : {}),
    },
    res: { status, ok: status >= 200 && status < 300, body },
    get: () => ({}),
    set: mock(() => {}),
  }
}

const callWithMsg = (calls: any[][], msg: string) =>
  calls.find((call) => call[1] === msg)

describe("request log formatting", () => {
  test("incoming request is logged flat with method, path and message", async () => {
    const middleware = LogMiddleware(Subsystem.Server)
    const context: any = makeContext({
      method: "GET",
      path: "/api/chat",
      query: { query: "hello" },
    })
    await middleware(context, async () => {})

    const incoming = mockLogger.info.mock.calls[0]
    expect(incoming[0].message).toBe("Incoming request")
    const data = incoming[0]
    expect(data.method).toBe("GET")
    expect(data.path).toBe("/api/chat")
    expect(data.query).toBe("hello")
    expect(data.message).toBe("Incoming request")
  })

  test("successful response is logged flat with top-level status", async () => {
    const middleware = LogMiddleware(Subsystem.Server)
    const context: any = makeContext({ status: 200 })
    await middleware(context, async () => {})

    const completed = callWithMsg(mockLogger.info.mock.calls, "Request completed")
    expect(completed).toBeDefined()
    const data = completed[0]
    expect(data.status).toBe(200)
  })

  test("error response logs top-level status and preserves the body", async () => {
    const middleware = LogMiddleware(Subsystem.Server)
    const context: any = makeContext({ status: 500, body: "boom" })
    await middleware(context, async () => {})

    expect(mockLogger.error.mock.calls.length).toBe(1)
    const data = mockLogger.error.mock.calls[0][0]
    expect(data.status).toBe(500)
    expect(data.error).toBe("boom")
  })
})
