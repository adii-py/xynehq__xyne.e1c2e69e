import { describe, expect, test, beforeEach, afterEach } from "bun:test"
import { HealthStatusType } from "../health/type"
import { checkPaddleOCRHealth } from "../health/index"

describe("checkPaddleOCRHealth", () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    globalThis.fetch = async () => new Response("ok", { status: 200 })
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  test("reports Healthy when the OCR status endpoint returns 200 OK", async () => {
    const result = await checkPaddleOCRHealth()
    expect(result.status).toBe(HealthStatusType.Healthy)
    expect(result.serviceName).toBe("PaddleOCR")
  })

  test("reports Unhealthy when the OCR status endpoint returns a 500 error", async () => {
    globalThis.fetch = async () => new Response("boom", { status: 500 })
    const result = await checkPaddleOCRHealth()
    expect(result.status).toBe(HealthStatusType.Unhealthy)
    expect(result.serviceName).toBe("PaddleOCR")
    expect(result.details.message).toContain("Unhealthy")
  })

  test("reports Unhealthy when the OCR status endpoint returns a 503 error", async () => {
    globalThis.fetch = async () => new Response("unavailable", { status: 503 })
    const result = await checkPaddleOCRHealth()
    expect(result.status).toBe(HealthStatusType.Unhealthy)
  })
})
