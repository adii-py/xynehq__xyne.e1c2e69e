import { describe, expect, test, mock, beforeEach } from "bun:test"
import config from "@/config"

class MockBoss {
  schedule = mock(async (_name: string, _cron: string, _data: unknown, _opts: unknown) => "scheduled-id")
  send = mock(async (_name: string, _data: unknown, _opts: unknown) => "job-id")
  work = mock(async (_queue: string, _handler: unknown) => {})
  start = mock(async () => {})
  createQueue = mock(async () => {})
  on = mock(() => {})
  clearStorage = mock(async () => {})
}

mock.module("pg-boss", () => ({ default: MockBoss }))
mock.module("@/integrations/google", () => ({
  handleGoogleOAuthIngestion: mock(async () => {}),
  handleGoogleServiceAccountIngestion: mock(async () => {}),
  syncGoogleWorkspace: mock(async () => {}),
}))
mock.module("@/integrations/google/sync", () => ({
  handleGoogleOAuthChanges: mock(async () => {}),
  handleGoogleServiceAccountChanges: mock(async () => {}),
}))
mock.module("@/integrations/google/utils", () => ({
  checkDownloadsFolder: mock(async () => {}),
}))
mock.module("@/db/client", () => ({ db: {} }))
mock.module("@/db/oauthProvider", () => ({
  getOAuthProvider: mock(async () => ({
    connectorId: 5,
    clientId: "client-id",
    clientSecret: "client-secret",
    app: "GoogleDrive",
  })),
}))
mock.module("@/db/connector", () => ({
  getConnector: mock(async () => ({})),
  updateConnector: mock(async () => ({
    id: 99,
    externalId: "ext-99",
    authType: "OAuth",
  })),
}))
mock.module("arctic", () => ({
  Google: class {
    constructor(
      public cid: string,
      public csec: string,
      public redirect: string,
    ) {}
    async validateAuthorizationCode(_code: string, _verifier: string) {
      return { accessTokenExpiresAt: () => 1_700_000_000, data: {} }
    }
  },
}))
mock.module("hono/cookie", () => ({
  getCookie: mock(() => "random-123"),
  setCookie: mock(() => {}),
  deleteCookie: mock(() => {}),
}))
mock.module("@/logger", () => ({
  getLogger: () => ({
    info: mock(() => {}),
    error: mock(() => {}),
    debug: mock(() => {}),
    warn: mock(() => {}),
    child: () => ({
      info: mock(() => {}),
      error: mock(() => {}),
      debug: mock(() => {}),
      warn: mock(() => {}),
    }),
  }),
}))

const queue = await import("@/queue")
const { OAuthCallback } = await import("@/api/oauth")
const JwtPayloadKey = config.JwtPayloadKey as string

const sendOptions = (): Record<string, unknown>[] =>
  (queue.boss.send.mock.calls as unknown[][]).map(
    (call) => (call[2] ?? {}) as Record<string, unknown>,
  )

beforeEach(() => {
  queue.boss.send.mockClear()
})

describe("oauth callback enqueues ingestion jobs", () => {
  const buildC = () => ({
    get: (key: string) =>
      key === JwtPayloadKey
        ? { sub: "user@example.com", workspaceId: 1 }
        : undefined,
    req: {
      query: () => ({
        state: JSON.stringify({ app: "GoogleDrive", random: "random-123" }),
        code: "auth-code",
      }),
    },
    redirect: mock((url: string) => url),
    json: mock(() => {}),
  })

  test("enqueues the SaaS ingestion job with an expiry window", async () => {
    const c = buildC()
    await OAuthCallback(c)

    const sent = sendOptions()
    expect(sent.length).toBeGreaterThan(0)
    for (const opts of sent) {
      expect(opts.expireInHours).toBeDefined()
    }
  })

  test("applies the configured job expiry to the sent job", async () => {
    const c = buildC()
    await OAuthCallback(c)

    const expected = config.JobExpiryHours
    expect(expected).toBeDefined()
    const sent = sendOptions()
    expect(sent.length).toBeGreaterThan(0)
    for (const opts of sent) {
      expect(opts.expireInHours).toBe(expected)
    }
  })
})
