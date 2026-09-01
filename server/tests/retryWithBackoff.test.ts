import { describe, expect, test, mock, beforeEach, afterEach } from "bun:test"
import { retryWithBackoff } from "../utils"
import { Apps } from "../shared/types"

const originalSetTimeout = global.setTimeout

// Speed up exponential backoff by resolving setTimeout immediately.
const mockSetTimeout = (fn: () => void) => {
  fn()
  return 0 as unknown as NodeJS.Timeout
}

beforeEach(() => {
  global.setTimeout = mock(mockSetTimeout) as unknown as typeof setTimeout
})

afterEach(() => {
  global.setTimeout = originalSetTimeout
})

const ctx = "test-context"
const app = Apps.GoogleDrive

const googleError = (code: number, reason?: string) => {
  const err: any = new Error(`Google API error ${code}`)
  err.code = code
  if (reason) {
    err.errors = [{ reason }]
  }
  return err
}

describe("retryWithBackoff 403 rate limit handling", () => {
  test("retries and succeeds on 403 userRateLimitExceeded", async () => {
    let calls = 0
    const fn = async () => {
      calls++
      if (calls === 1) throw googleError(403, "userRateLimitExceeded")
      return "ok"
    }
    const result = await retryWithBackoff(fn, ctx, app)
    expect(result).toBe("ok")
    expect(calls).toBe(2)
  })

  test("retries and succeeds on 403 rateLimitExceeded", async () => {
    let calls = 0
    const fn = async () => {
      calls++
      if (calls === 1) throw googleError(403, "rateLimitExceeded")
      return "ok"
    }
    const result = await retryWithBackoff(fn, ctx, app)
    expect(result).toBe("ok")
    expect(calls).toBe(2)
  })

  test("keeps retrying on persistent 403 rateLimitExceeded before giving up", async () => {
    let calls = 0
    const fn = async () => {
      calls++
      throw googleError(403, "rateLimitExceeded")
    }
    await expect(retryWithBackoff(fn, ctx, app)).rejects.toBeTruthy()
    // The 403 rate-limit error is retried (with backoff) multiple times
    // before the retry budget is exhausted.
    expect(calls).toBeGreaterThan(1)
  })
})
