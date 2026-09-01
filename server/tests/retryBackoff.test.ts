import { describe, expect, test, mock, afterEach } from "bun:test"
import { retryWithBackoff } from "../utils"
import { Apps } from "../shared/types"

// Silence the module's logger so retry diagnostics don't pollute test output.
mock.module("../logger", () => ({
  getLogger: () => ({ info: () => {}, warn: () => {}, error: () => {}, debug: () => {} }),
  Subsystem: { Utils: "Utils" },
  LogMiddleware: () => async (_c: unknown, next: () => Promise<void>) => next(),
}))

const realSetTimeout = global.setTimeout
const realRandom = Math.random

afterEach(() => {
  global.setTimeout = realSetTimeout
  Math.random = realRandom
})

// Mock setTimeout so `delay()` runs instantly, and record the requested wait times.
// Force deterministic jitter (jitter = Math.random() * 800).
function installClock(): number[] {
  const recorded: number[] = []
  Math.random = () => 0.5 // jitter = 400ms
  ;(global as any).setTimeout = (fn: () => void, ms: number) => {
    recorded.push(ms)
    queueMicrotask(fn)
    return 0 as any
  }
  return recorded
}

function quotaError(): Error {
  const e = new Error("Quota exceeded") as any
  e.code = 429
  return e
}

describe("retryWithBackoff (retryable quota errors)", () => {
  test("applies positive jitter on top of the exponential base wait time", async () => {
    const recorded = installClock()
    let calls = 0
    const result = await retryWithBackoff(
      async () => {
        calls++
        if (calls === 1) throw quotaError()
        return "ok"
      },
      "failToPass-jitter",
      Apps.GoogleDrive,
    )

    expect(result).toBe("ok")
    expect(recorded.length).toBe(1)
    // Base wait for retries=0 is 3000ms; jitter must ADD to it, never subtract below it.
    expect(recorded[0]).toBeGreaterThanOrEqual(3000)
  })

  test("increments the retry counter so exponential backoff grows between consecutive failures", async () => {
    const recorded = installClock()
    let calls = 0
    const result = await retryWithBackoff(
      async () => {
        calls++
        if (calls <= 2) throw quotaError()
        return "ok"
      },
      "failToPass-retries",
      Apps.GoogleDrive,
    )

    expect(result).toBe("ok")
    expect(recorded.length).toBe(2)
    // retries=0 -> ~3400ms, retries=1 -> ~6400ms : the second wait must be strictly larger.
    expect(recorded[0]).toBeGreaterThanOrEqual(3000)
    expect(recorded[1]).toBeGreaterThan(recorded[0])
  })

  test("deep retry branch: the nth retry waits for 2^(n-1)*3000 + jitter", async () => {
    const recorded = installClock()
    let calls = 0
    const result = await retryWithBackoff(
      async () => {
        calls++
        if (calls <= 3) throw quotaError()
        return "ok"
      },
      "failToPass-deep",
      Apps.GoogleDrive,
    )

    expect(result).toBe("ok")
    expect(recorded.length).toBe(3)
    // Third retry happens at retries=2: expected wait = 2^2*3000 + 400 = 12400
    expect(recorded[2]).toBe(12400)
    expect(recorded[1]).toBe(6400)
    expect(recorded[0]).toBe(3400)
  })
})
