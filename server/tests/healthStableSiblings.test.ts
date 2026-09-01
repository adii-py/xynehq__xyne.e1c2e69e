import { describe, expect, test, beforeEach, afterEach } from "bun:test"
import { HealthStatusType } from "../health/type"
import { checkDoclingHealth } from "../health/index"

describe("checkDoclingHealth", () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    globalThis.fetch = async () => new Response('{"models_loaded": true}', { status: 200 })
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  test("reports Healthy when the Docling health endpoint returns 200", async () => {
    const result = await checkDoclingHealth()
    expect(result.status).toBe(HealthStatusType.Healthy)
    expect(result.serviceName).toBe("Docling")
  })

  test("reports Healthy with modelsLoaded set from the response body", async () => {
    globalThis.fetch = async () => new Response('{"models_loaded": true}', { status: 200 })
    const result = await checkDoclingHealth()
    expect(result.status).toBe(HealthStatusType.Healthy)
    expect(result.details.modelsLoaded).toBe(true)
  })

  test("reports Unhealthy when the Docling health endpoint returns an error status", async () => {
    globalThis.fetch = async () => new Response("error", { status: 500 })
    const result = await checkDoclingHealth()
    expect(result.status).toBe(HealthStatusType.Unhealthy)
    expect(result.serviceName).toBe("Docling")
  })

  test("reports Unhealthy and includes error details when fetch rejects", async () => {
    globalThis.fetch = async () => {
      throw new Error("Docling connection refused")
    }
    const result = await checkDoclingHealth()
    expect(result.status).toBe(HealthStatusType.Unhealthy)
    expect(result.details.error).toBe("Docling connection refused")
  })
})
