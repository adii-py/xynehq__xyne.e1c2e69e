import { describe, expect, test, mock, beforeEach, afterEach } from "bun:test"
import { AuthType, Apps } from "@/shared/types"

// This module is imported before the mocks are registered, so we re-import the
// module under test dynamically after registering all mocks below.
const originalEnv = { ...process.env }

// The configured session auth type that would flow from process.env.AUTH_TYPE
// into config.CurrentAuthType. Made mutable so each case can pick a value.
let sessionAuthType: AuthType = AuthType.OAuth
const syncJobCalls: Array<[unknown, Apps, AuthType, string]> = []
const vespaSearchCalls: any[] = []
const slackSpy = mock(() => null)

mock.module("@/db/client", () => ({ db: {} }))
mock.module("@/db/connector", () => ({
  getConnectorByAppAndEmailId: slackSpy,
  db: {},
}))
mock.module("@/db/syncJob", () => ({
  getAppSyncJobsByEmail: mock(
    (trx: unknown, app: Apps, authType: AuthType, email: string) => {
      syncJobCalls.push([trx, app, authType, email])
      return []
    },
  ),
}))
mock.module("@/search/utils", () => ({
  extractDriveIds: mock(async () => []),
  extractCollectionVespaIds: mock(async () => []),
}))
mock.module("@xyne/vespa-ts", () => ({
  createDefaultConfig: () => ({}),
  createVespaService: () =>
    new Proxy(
      {},
      {
        get: (_target, prop) => {
          if (prop === "searchVespa") {
            return mock((_q, _e, _a, _ent, opts) => {
              vespaSearchCalls.push(opts)
              return Promise.resolve({ ok: true })
            })
          }
          return mock(() => Promise.resolve({}))
        },
      },
    ),
}))
mock.module("@/config", () => ({
  default: {
    vespaBaseHost: "0.0.0.0",
    VespaPageSize: 10,
    isDebugMode: false,
    vespaMaxRetryAttempts: 1,
    vespaRetryDelay: 1,
    vespaEndpoint: "http://0.0.0.0:8080",
    defaultRecencyDecayRate: 0.1,
    get CurrentAuthType() {
      return sessionAuthType
    },
  },
  CLUSTER: "cluster",
  NAMESPACE: "namespace",
}))

const { searchVespa } = await import("@/search/vespa")

beforeEach(() => {
  syncJobCalls.length = 0
  vespaSearchCalls.length = 0
  sessionAuthType = AuthType.OAuth
  process.env.NODE_ENV = "test"
})

afterEach(() => {
  process.env = { ...originalEnv }
})

describe("searchVespa fetches user sync jobs based on session auth type", () => {
  test("non-production session configured as service_account is honored", async () => {
    sessionAuthType = AuthType.ServiceAccount
    process.env.NODE_ENV = "development"
    await searchVespa("hello", "user@example.com", null, null, { limit: 5 })

    const apps = syncJobCalls.map((call) => call[1])
    const authTypes = syncJobCalls.map((call) => call[2])
    expect(apps).toEqual([
      Apps.GoogleDrive,
      Apps.Gmail,
      Apps.GoogleCalendar,
    ])
    expect(authTypes).toEqual([
      AuthType.ServiceAccount,
      AuthType.ServiceAccount,
      AuthType.ServiceAccount,
    ])
  })

  test("production session configured as oauth is still honored", async () => {
    sessionAuthType = AuthType.OAuth
    process.env.NODE_ENV = "production"
    await searchVespa("hello", "user@example.com", null, null, { limit: 5 })

    const authTypes = syncJobCalls.map((call) => call[2])
    expect(authTypes).toEqual([
      AuthType.OAuth,
      AuthType.OAuth,
      AuthType.OAuth,
    ])
  })
})
