import { describe, expect, test, mock, beforeAll } from "bun:test"

// Mocks are registered before the module under test is imported (lazily in
// beforeAll) so they reliably take effect.
mock.module("../logger", () => ({
  getLogger: () => ({
    error: mock(() => {}),
    info: mock(() => {}),
    warn: mock(() => {}),
    debug: mock(() => {}),
    child: () => ({
      error: mock(() => {}),
      info: mock(() => {}),
      warn: mock(() => {}),
      debug: mock(() => {}),
    }),
  }),
  LogMiddleware: () => async (c: unknown, next: () => unknown) => {
    await next()
  },
}))

mock.module("@/config", () => ({
  default: {
    vespaBaseHost: "localhost",
    vespaFeedPort: 8080,
    vespaQueryPort: 8081,
    paddleStatusEndpoint: "http://localhost:8000/instance_status",
    getDatabaseUrl: () => "postgres://xyne:xyne@localhost:5432/xyne",
  },
  NAMESPACE: "namespace",
  CLUSTER: "cluster",
}))

mock.module("@/db/client", () => ({
  db: {
    execute: mock(() => Promise.resolve({})),
  },
}))

mock.module("@/auth/keycloak", () => ({
  getExpectedKeycloakIssuer: () => "issuer",
  getKeycloakWebConfig: () => null,
}))

let checkPaddleOCRHealth: () => Promise<{ status: string; serviceName: string }>
let checkOverallSystemHealth: () => Promise<{
  status: string
  summary: { healthyServices: number; unhealthyServices: number }
  services: Record<string, { status: string }>
}>

beforeAll(async () => {
  const mod = await import("@/health")
  checkPaddleOCRHealth = mod.checkPaddleOCRHealth
  checkOverallSystemHealth = mod.checkOverallSystemHealth
})

describe("checkPaddleOCRHealth (stable sibling)", () => {
  test("returns healthy when the OCR status endpoint responds OK", async () => {
    global.fetch = mock(async () =>
      new Response("OK", {
        status: 200,
        headers: { "content-type": "text/plain" },
      }),
    ) as unknown as typeof fetch

    const result = await checkPaddleOCRHealth()
    expect(result.status).toBe("healthy")
    expect(result.serviceName).toBe("PaddleOCR")
  })

  test("returns unhealthy when the OCR status endpoint fails", async () => {
    global.fetch = mock(async () => {
      throw new Error("connection refused")
    }) as unknown as typeof fetch

    const result = await checkPaddleOCRHealth()
    expect(result.status).toBe("unhealthy")
    expect(result.serviceName).toBe("PaddleOCR")
  })

  test("returns unhealthy when the OCR status endpoint is not OK", async () => {
    global.fetch = mock(async () =>
      new Response("Service Unavailable", {
        status: 503,
        headers: { "content-type": "text/plain" },
      }),
    ) as unknown as typeof fetch

    const result = await checkPaddleOCRHealth()
    expect(result.status).toBe("unhealthy")
  })
})

describe("checkOverallSystemHealth response (stable, unaffected by the log)", () => {
  test("still returns an unhealthy overall status with the correct summary when a service is unhealthy", async () => {
    global.fetch = mock(
      async (input: RequestInfo | URL): Promise<Response> => {
        const url = String(input)
        if (url.includes("/state/v1/health")) {
          return new Response(JSON.stringify({ status: { code: "up" } }), {
            status: 200,
            headers: { "content-type": "application/json" },
          })
        }
        if (url.includes("/instance_status")) {
          throw new Error("connection refused")
        }
        return new Response("OK", {
          status: 200,
          headers: { "content-type": "text/html" },
        })
      },
    ) as unknown as typeof fetch

    const result = await checkOverallSystemHealth()
    expect(result.status).toBe("unhealthy")
    expect(result.summary.healthyServices).toBe(2)
    expect(result.summary.unhealthyServices).toBe(1)
    expect(result.services.postgres?.status).toBe("healthy")
    expect(result.services.paddleOCR?.status).toBe("unhealthy")
  })
})
