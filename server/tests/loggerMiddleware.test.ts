import { describe, expect, test, mock } from "bun:test"
import { Subsystem } from "@/types"

let mockLogger: any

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

describe("request logging middleware", () => {
  test("propagates a caller-provided request id and stores it on the context", async () => {
    const middleware = LogMiddleware(Subsystem.Server)
    const context: any = makeContext({ reqRequestId: "custom-req-42" })
    await middleware(context, async () => {})

    expect(context.set.mock.calls).toContainEqual(["requestId", "custom-req-42"])
    const incoming = mockLogger.info.mock.calls[0]
    expect(incoming[0].requestId).toBe("custom-req-42")
  })

  test("logs redirect responses at info level, not as an error", async () => {
    const middleware = LogMiddleware(Subsystem.Server)
    const context: any = makeContext({ status: 302 })
    await middleware(context, async () => {})

    const redirected = callWithMsg(mockLogger.info.mock.calls, "Request redirected")
    expect(redirected).toBeDefined()
    expect(mockLogger.error.mock.calls.length).toBe(0)
  })

  test("logs successful responses at info level, not as an error", async () => {
    const middleware = LogMiddleware(Subsystem.Server)
    const context: any = makeContext({ status: 200 })
    await middleware(context, async () => {})

    const completed = callWithMsg(mockLogger.info.mock.calls, "Request completed")
    expect(completed).toBeDefined()
    expect(mockLogger.error.mock.calls.length).toBe(0)
  })
})
