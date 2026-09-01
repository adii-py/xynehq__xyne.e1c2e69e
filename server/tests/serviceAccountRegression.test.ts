import { describe, expect, test, mock } from "bun:test"

const insertConnectorCalls: any[][] = []

mock.module("@/queue", () => ({
  boss: {
    send: (...args: any[]) => {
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
  insertConnector: async (...args: any[]) => {
    insertConnectorCalls.push(args)
    return {
      id: "c1",
      externalId: "ext1",
      workspaceId: "w1",
      workspaceExternalId: "wext1",
      authType: "service-account",
    }
  },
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
  handleGoogleServiceAccountIngestion: async () => {},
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

describe("service account connection regression (stable behavior)", () => {
  test("a successful connection returns the created connector id", async () => {
    const c = makeContext("google-drive")
    const res: any = await AddServiceConnection(c)

    expect(res.status).toBe(200)
    expect(res.body.id).toBe("ext1")
    expect(res.body.success).toBe(true)
  })

  test("connections are always inserted as service-account connectors", async () => {
    insertConnectorCalls.length = 0
    const c = makeContext("google-drive")
    await AddServiceConnection(c)

    expect(insertConnectorCalls.length).toBe(1)
    const args = insertConnectorCalls[0]
    // name contains the service-account suffix and auth type is SA
    expect(args[4]).toContain("service_account")
    expect(args[6]).toBe("service_account")
    expect(args[7]).toBe("google-drive")
  })
})
