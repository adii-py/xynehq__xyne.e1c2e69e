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
import { Apps } from "@/search/types"

// Helper to build a fake OAuth2 client that records refresh/setCredentials calls
const fakeOAuthClient = (opts: { credentials?: Record<string, unknown> } = {}) => {
  const client: any = {
    refreshed: 0,
    setCalls: 0,
    credentials: opts.credentials ?? { access_token: "refreshed-token" },
  }
  client.refreshAccessToken = mock(async () => {
    client.refreshed += 1
    return { credentials: client.credentials }
  })
  client.setCredentials = mock((creds: any) => {
    client.setCalls += 1
    client.credentials = creds
  })
  return client
}

// Helpers to build errors that mimic googleapis rejection shapes
const googleError = (code: number | string) => {
  const e: any = new Error(`google api error ${code}`)
  e.code = code
  return e
}

const installImmediateTimers = () => {
  // @ts-ignore
  global.setTimeout = mock((fn: any) => {
    fn()
    return 0 as any
  })
}

describe("retryWithBackoff OAuth 401 handling", () => {
  afterAll(() => {
    mock.restore()
  })

  test("refreshes the OAuth access token and retries after a 401", async () => {
    installImmediateTimers()
    const client = fakeOAuthClient({ credentials: { access_token: "refreshed-token" } })
    let calls = 0
    const fn = async () => {
      calls += 1
      if (calls === 1) throw googleError(401)
      return "success"
    }

    const result = await retryWithBackoff(fn, "fetch google data", Apps.Gmail, 0, client)

    expect(result).toBe("success")
    expect(calls).toBe(2)
    expect(client.refreshAccessToken).toHaveBeenCalledTimes(1)
    expect(client.setCredentials).toHaveBeenCalledTimes(1)
  })

  test("throws a clear error when a 401 occurs for a non-Google app", async () => {
    const client = fakeOAuthClient()
    const fn = async () => {
      throw googleError(401)
    }

    await expect(
      retryWithBackoff(fn, "fetch notion data", Apps.Notion, 0, client),
    ).rejects.toThrow("401 error for unsupported app")
    expect(client.refreshAccessToken).not.toHaveBeenCalled()
  })

  test("rethrows the original 401 error once retries are exhausted", async () => {
    installImmediateTimers()
    const client = fakeOAuthClient()
    const fn = async () => {
      throw googleError(401)
    }

    // start near the retry ceiling so only a single refresh attempt is made
    const { retryWithBackoff: rwb } = await import("@/utils")
    const MAX_RETRIES = 10
    await expect(
      rwb(fn, "fetch google data", Apps.Gmail, MAX_RETRIES - 1, client),
    ).rejects.toThrow(/google api error 401/)
    expect(client.refreshAccessToken).toHaveBeenCalledTimes(1)
  })
})
