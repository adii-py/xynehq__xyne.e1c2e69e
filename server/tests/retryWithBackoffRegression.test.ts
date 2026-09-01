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

describe("retryWithBackoff regression", () => {
  test("still retries and succeeds on 429 quota error", async () => {
    let calls = 0
    const fn = async () => {
      calls++
      if (calls === 1) throw googleError(429)
      return "ok"
    }
    const result = await retryWithBackoff(fn, ctx, app)
    expect(result).toBe("ok")
    expect(calls).toBe(2)
  })

  test("does not retry on 403 with a non-rate-limit reason", async () => {
    let calls = 0
    const fn = async () => {
      calls++
      throw googleError(403, "accessNotConfigured")
    }
    await expect(retryWithBackoff(fn, ctx, app)).rejects.toBeTruthy()
    expect(calls).toBe(1)
  })

  test("does not retry on 403 with no reason", async () => {
    let calls = 0
    const fn = async () => {
      calls++
      throw googleError(403)
    }
    await expect(retryWithBackoff(fn, ctx, app)).rejects.toBeTruthy()
    expect(calls).toBe(1)
  })

  test("does not retry on a generic 500 error", async () => {
    let calls = 0
    const fn = async () => {
      calls++
      throw googleError(500)
    }
    await expect(retryWithBackoff(fn, ctx, app)).rejects.toBeTruthy()
    expect(calls).toBe(1)
  })
})
