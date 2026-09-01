import { describe, expect, test, mock, afterAll } from "bun:test"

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

const { retryWithBackoff } = await import("@/utils")

const installImmediateTimers = () => {
  // @ts-ignore
  global.setTimeout = mock((fn: any) => {
    fn()
    return 0 as any
  })
}

const googleError = (code: number | string, message?: string) => {
  const e: any = new Error(message ?? `google api error ${code}`)
  e.code = code
  return e
}

describe("retryWithBackoff quota/timeout backoff", () => {
  afterAll(() => {
    mock.restore()
  })

  test("retries a quota (429) error and then succeeds", async () => {
    installImmediateTimers()
    let calls = 0
    const fn = async () => {
      calls += 1
      if (calls === 1) throw googleError(429, "Quota exceeded")
      return "done"
    }

    const result = await retryWithBackoff(fn, "fetch quota-limited data", 0)

    expect(result).toBe("done")
    expect(calls).toBe(2)
  })

  test("retries a timeout error and then succeeds", async () => {
    installImmediateTimers()
    let calls = 0
    const fn = async () => {
      calls += 1
      if (calls === 1) throw googleError("ETIMEDOUT")
      return "done"
    }

    const result = await retryWithBackoff(fn, "fetch slow data", 0)

    expect(result).toBe("done")
    expect(calls).toBe(2)
  })

  test("returns immediately on a successful first attempt", async () => {
    let calls = 0
    const fn = async () => {
      calls += 1
      return "ok"
    }

    const result = await retryWithBackoff(fn, "fetch fast data", 0)

    expect(result).toBe("ok")
    expect(calls).toBe(1)
  })
})
