import { describe, expect, test, mock, beforeEach } from "bun:test"

// ---------------------------------------------------------------------------
// Module mocks (must be registered before importing the route under test).
// ---------------------------------------------------------------------------
const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockLogger,
}
mock.module("@/logger", () => ({ getLogger: () => mockLogger }))

const Apps = {
  GoogleWorkspace: "google-workspace",
  GoogleDrive: "google-drive",
  Gmail: "gmail",
  GoogleCalendar: "google-calendar",
  Notion: "notion",
  Slack: "slack",
}
mock.module("@/shared/types", () => ({
  Apps,
  AuthType: { OAuth: "oauth", ServiceAccount: "service-account" },
  ConnectorStatus: {
    Connected: "connected",
    Authenticated: "authenticated",
    Connecting: "connecting",
  },
}))

mock.module("@/config", () => ({
  default: {
    JwtPayloadKey: "jwtPayload",
    JobExpiryHours: 23,
    slackHost: "https://slack-host.test",
    host: "https://app.test",
  },
}))

mock.module("@/types", () => ({
  Subsystem: { Api: "api", Db: "db", Queue: "queue" },
  ConnectorType: { SaaS: "saas" },
}))

mock.module("@/db/schema", () => ({}))
mock.module("@/db/client", () => ({ db: {} }))
mock.module("@/db/user", () => ({ getUserByEmail: mock() }))
mock.module("@/db/connector", () => ({
  getConnector: mock(),
  updateConnector: mock(),
}))
mock.module("@/db/oauthProvider", () => ({ getOAuthProvider: mock() }))
mock.module("@/queue", () => ({ boss: {}, SaaSQueue: "ingestion-saas" }))
mock.module("@/errors", () => ({
  NoUserFound: class NoUserFound extends Error {},
  OAuthCallbackError: class OAuthCallbackError extends Error {},
  NoConnectorsFound: class NoConnectorsFound extends Error {},
}))
mock.module("@/utils", () => ({
  IsGoogleApp: (app: string) =>
    app === "google-workspace" ||
    app === "google-drive" ||
    app === "gmail" ||
    app === "google-calendar",
  getErrorMessage: (e: any) =>
    e instanceof Error ? e.message : String(e),
}))
mock.module("@/integrations/google", () => ({
  handleGoogleOAuthIngestion: mock(),
}))
mock.module("@/integrations/slack", () => ({ handleSlackIngestion: mock() }))
mock.module("@/integrations/abortManager", () => ({
  globalAbortControllers: new Map(),
}))
mock.module("arctic", () => ({
  Google: class Google {
    constructor() {}
    async validateAuthorizationCode() {
      return { data: { accessToken: "at" }, accessTokenExpiresAt: () => 123 }
    }
  },
  Slack: class Slack {},
}))
mock.module("hono/cookie", () => ({
  getCookie: (c: any, name: string) =>
    c._cookies ? c._cookies[name] : undefined,
}))

import { OAuthCallback } from "@/api/oauth"

const { getUserByEmail } = await import("@/db/user")
const { getOAuthProvider } = await import("@/db/oauthProvider")
const { updateConnector } = await import("@/db/connector")
const { handleGoogleOAuthIngestion } = await import("@/integrations/google")

function buildContext({
  state,
  cookies,
  sub = "user@example.com",
}: {
  state?: string
  cookies?: Record<string, string>
  sub?: string
}) {
  const query: Record<string, string> = {}
  if (state !== undefined) query.state = state
  const c: any = {
    _cookies: cookies || {},
    get: () => ({ sub, workspaceId: 1 }),
    req: {
      query: () => query,
      valid: () => ({}),
    },
    json: (body: any) =>
      new Response(JSON.stringify(body), { status: 200 }),
    redirect: (url: string) =>
      new Response(null, { status: 302, headers: { Location: url } }),
  }
  return c
}

function googleState() {
  return JSON.stringify({ app: "google-drive", random: "r1" })
}

describe("background Google OAuth ingestion error containment", () => {
  beforeEach(() => {
    ;(getUserByEmail as any).mockResolvedValue([
      { id: 1, workspaceId: 1, workspaceExternalId: "w", externalId: "ext" },
    ])
    ;(getOAuthProvider as any).mockResolvedValue({
      clientId: "cid",
      clientSecret: "cs",
      connectorId: 5,
    })
    ;(updateConnector as any).mockResolvedValue({
      id: 5,
      externalId: "ext-5",
      app: "google-drive",
      authType: "oauth",
    })
  })

  test("a rejecting background ingestion does not crash the OAuth callback", async () => {
    ;(handleGoogleOAuthIngestion as any).mockRejectedValue(
      new Error("ingestion boom"),
    )
    const res = await OAuthCallback(
      buildContext({
        state: googleState(),
        cookies: {
          "google-drive-state": "r1",
          "google-drive-code-verifier": "v1",
        },
      }),
    )
    await new Promise((r) => setTimeout(r, 25))
    expect(res.status).toBe(302)
  })

  test("a non-Error rejection value is still contained", async () => {
    ;(handleGoogleOAuthIngestion as any).mockRejectedValue(
      "raw failure string",
    )
    const res = await OAuthCallback(
      buildContext({
        state: googleState(),
        cookies: {
          "google-drive-state": "r1",
          "google-drive-code-verifier": "v1",
        },
      }),
    )
    await new Promise((r) => setTimeout(r, 25))
    expect(res.status).toBe(302)
  })
})
