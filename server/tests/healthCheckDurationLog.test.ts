import { describe, expect, test, mock, beforeAll, beforeEach } from "bun:test"

// Mocks must be registered before the health module is imported. The health
// module is therefore loaded lazily inside beforeAll.
const infoCalls: unknown[][] = []
const mockPinoLogger = {
  error: mock(() => {}),
  info: mock((...args: unknown[]) => {
    infoCalls.push(args)
  }),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockPinoLogger,
}

mock.module("../logger", () => ({
  getLogger: () => mockPinoLogger,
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

let checkOverallSystemHealth: () => Promise<{ status: string }>

beforeAll(async () => {
  const mod = await import("@/health")
  checkOverallSystemHealth = mod.checkOverallSystemHealth
})

const okJson = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  })

const healthyFetch = mock(
  async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input)
    if (url.includes("/state/v1/health")) {
      return okJson({ status: { code: "up" } })
    }
    return new Response("OK", {
      status: 200,
      headers: { "content-type": "text/html" },
    })
  },
)

beforeEach(() => {
  infoCalls.length = 0
})

describe("checkOverallSystemHealth duration log", () => {
  test("emits a completion log with healthy counts when all services are healthy", async () => {
    global.fetch = healthyFetch as unknown as typeof fetch
    await checkOverallSystemHealth()

    const completion = infoCalls.find((args) =>
      String(args[0]).includes("Completed overall system health check"),
    )
    expect(completion).toBeDefined()
    const message = String(completion?.[0])
    expect(message).toContain("Status: healthy")
    expect(message).toContain("Healthy: 3")
    expect(message).toContain("Degraded: 0")
    expect(message).toContain("Unhealthy: 0")
  })

  test("emits a completion log reflecting a degraded service", async () => {
    // Both vespa containers report a degraded status code (not down), so the
    // combined Vespa health is Degraded regardless of VESPA_REQUIRED.
    const urlAware = mock(
      async (input: RequestInfo | URL): Promise<Response> => {
        const url = String(input)
        if (url.includes("/state/v1/health")) {
          return okJson({ status: { code: "degraded" } })
        }
        if (url.includes("/instance_status")) {
          return new Response("OK", {
            status: 200,
            headers: { "content-type": "text/plain" },
          })
        }
        return new Response("OK", {
          status: 200,
          headers: { "content-type": "text/html" },
        })
      },
    )
    global.fetch = urlAware as unknown as typeof fetch
    await checkOverallSystemHealth()

    const completion = infoCalls.find((args) =>
      String(args[0]).includes("Completed overall system health check"),
    )
    expect(completion).toBeDefined()
    const message = String(completion?.[0])
    expect(message).toContain("Status: degraded")
    expect(message).toContain("Healthy: 2")
    expect(message).toContain("Degraded: 1")
    expect(message).toContain("Unhealthy: 0")
  })

  test("emits a completion log when a service is unhealthy", async () => {
    const urlAware = mock(
      async (input: RequestInfo | URL): Promise<Response> => {
        const url = String(input)
        if (url.includes("/state/v1/health")) {
          return okJson({ status: { code: "up" } })
        }
        if (url.includes("/instance_status")) {
          throw new Error("connection refused")
        }
        return new Response("OK", {
          status: 200,
          headers: { "content-type": "text/html" },
        })
      },
    )
    global.fetch = urlAware as unknown as typeof fetch
    await checkOverallSystemHealth()

    const completion = infoCalls.find((args) =>
      String(args[0]).includes("Completed overall system health check"),
    )
    expect(completion).toBeDefined()
    const message = String(completion?.[0])
    expect(message).toContain("Status: unhealthy")
    expect(message).toContain("Healthy: 2")
    expect(message).toContain("Unhealthy: 1")
  })
})
