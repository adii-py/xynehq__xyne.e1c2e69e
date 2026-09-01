import { describe, expect, test, mock } from "bun:test"

// ---- Records that let us observe the routing decision made by the admin
// service-account connection handler. ----
const handledPayloads: any[] = []
const bossSendCalls: any[] = []

// Mock heavy external modules before the admin endpoint is imported.
mock.module("@/queue", () => ({
  boss: {
    send: (...args: any[]) => {
      bossSendCalls.push(args)
      return "job-123"
    },
    complete: () => Promise.resolve(),
    fail: () => Promise.resolve(),
  },
  SaaSQueue: "saas-queue",
}))

mock.module("@/config", () => ({
  default: {
    JwtPayloadKey: "jwtPayload",
    JobExpiryHours: 23,
    serviceAccountWhitelistedEmails: ["alice@corp.com", "bob@corp.com"],
  },
}))

// Keep the db layer inert so the handler's transaction wrapper never touches a
// real database during the test.
mock.module("@/db/client", () => ({
  db: {
    transaction: async (fn: any) => fn({ __tx: true }),
  },
}))

mock.module("@/db/user", () => ({
  getUserByEmail: async () => [
    {
      id: "u1",
      workspaceId: "w1",
      workspaceExternalId: "wext1",
      email: "admin@corp.com",
    },
  ],
}))

mock.module("@/db/connector", () => ({
  insertConnector: async () => ({
    id: "c1",
    externalId: "ext1",
    workspaceId: "w1",
    workspaceExternalId: "wext1",
    authType: "service-account",
  }),
  getConnectorByExternalId: async () => ({}),
  getConnectors: async () => [],
}))

mock.module("@/db/oauthProvider", () => ({
  createOAuthProvider: async () => ({}),
  getOAuthProvider: async () => ({}),
}))

mock.module("@/utils", () => ({
  IsGoogleApp: (app: string) => app === "google-drive",
  getErrorMessage: (e: unknown) => (e as Error)?.message ?? String(e),
  setCookieByEnv: () => {},
}))

mock.module("@/integrations/google", () => ({
  handleGoogleServiceAccountIngestion: async (payload: any) => {
    handledPayloads.push(payload)
  },
}))

const { AddServiceConnection } = await import("@/api/admin")

const makeContext = (app: string) => {
  const responses: any[] = []
  const c: any = {
    get: (key: string) =>
      key === "jwtPayload" ? { sub: "admin@corp.com", workspaceId: "w1" } : {},
    req: {
      valid: () => ({
        "service-key": { text: async () => JSON.stringify({ type: "service_account" }) },
        email: "svc@corp.com",
        app,
      }),
    },
    json: (body: any) => {
      responses.push(body)
      return { status: 200, body }
    },
  }
  c.__responses = responses
  return c
}

describe("service account whitelist routing (changed behavior)", () => {
  test("for a Google app the handler is invoked directly with the whitelist attached", async () => {
    handledPayloads.length = 0
    bossSendCalls.length = 0
    const c = makeContext("google-drive")
    await AddServiceConnection(c)

    // A Google app must be handed straight to the google ingestion handler
    // with the configured whitelisted emails in the payload.
    expect(handledPayloads.length).toBe(1)
    const payload = handledPayloads[0]
    expect(payload.whiteListedEmails).toEqual(["alice@corp.com", "bob@corp.com"])
    expect(payload.app).toBe("google-drive")
  })

  test("for a Google app the background scheduler (pg-boss) is no longer used", async () => {
    handledPayloads.length = 0
    bossSendCalls.length = 0
    const c = makeContext("google-drive")
    await AddServiceConnection(c)

    expect(handledPayloads.length).toBe(1)
    expect(bossSendCalls.length).toBe(0)
  })
})
