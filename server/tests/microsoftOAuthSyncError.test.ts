import { beforeEach, describe, expect, mock, test } from "bun:test"
import { Apps, AuthType, SyncJobStatus } from "@/shared/types"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

// The OAuth handler bails out unless Microsoft client credentials are present,
// so we configure them before the module is loaded.
process.env.MICROSOFT_CLIENT_ID = "test-client-id"
process.env.MICROSOFT_CLIENT_SECRET = "test-client-secret"

// ---------------------------------------------------------------------------
// Behavior under test: handleMicrosoftOAuthChanges() error paths. These record
// a zeroed failed sync history for each OAuth app (Drive/Outlook) when their
// connector cannot be resolved. This is adjacent, stable behavior that is not
// touched by the SharePoint service-account fix.
// ---------------------------------------------------------------------------

const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child(): any {
    return mockLogger
  },
}

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  getLoggerWithChild: () => () => mockLogger,
  Subsystem: {},
}))

let insertSyncHistoryCalls: Array<Record<string, unknown>> = []

mock.module("@/db/client", () => ({
  db: {
    transaction: mock(async (cb: any) => cb({})),
  },
}))

mock.module("@/db/syncJob", () => ({
  insertSyncJob: mock(async () => null),
  getAppSyncJobs: mock(async () => []),
  getAppSyncJobsByEmail: mock(async () => []),
  updateSyncJob: mock(async () => ({}) as any),
  clearUserSyncJob: mock(async () => undefined),
}))

mock.module("@/db/connector", () => ({
  db: {},
  insertConnector: mock(async () => null),
  getConnectors: mock(async () => []),
  getConnectorByApp: mock(async () => null),
  getConnector: mock(async () => null),
  getOAuthConnectorWithCredentials: mock(async () => {
    throw new Error("oauth connector unavailable")
  }),
  getMicrosoftAuthConnectorWithCredentials: mock(async () => {
    throw new Error("service account connector unavailable")
  }),
  getConnectorByExternalId: mock(async () => null),
  getConnectorById: mock(async () => null),
  getConnectorByAppAndEmailId: mock(async () => null),
  updateConnector: mock(async () => null),
  deleteConnector: mock(async () => null),
  deleteOauthConnector: mock(async () => null),
  loadConnectorState: mock(async () => null),
  saveConnectorState: mock(async () => undefined),
  getDatabaseConnectorForUser: mock(async () => null),
  getOrCreateDatabaseConnectorKbCollectionId: mock(async () => null),
  getDatabaseConnectorExternalIdByKbCollectionId: mock(async () => null),
  clearDatabaseConnectorKbCollectionId: mock(async () => undefined),
}))

mock.module("@/db/user", () => ({
  getPublicUserAndWorkspaceByEmail: mock(async () => []),
  getUserAndWorkspaceByEmail: mock(async () => []),
  getUserAndWorkspaceByOnlyEmail: mock(async () => []),
  getUserByEmail: mock(async () => []),
  getUserByEmailInsensitive: mock(async () => []),
  createUser: mock(async () => null),
  saveRefreshTokenToDB: mock(async () => undefined),
  deleteRefreshTokenFromDB: mock(async () => undefined),
  getUserById: mock(async () => null),
  getUserMetaData: mock(async () => null),
  getUsersByWorkspace: mock(async () => []),
  getAllLoggedInUsers: mock(async () => []),
  getAllIngestedUsers: mock(async () => []),
  updateUser: mock(async () => null),
  updateUserTimezone: mock(async () => null),
  getUserFromJWT: mock(async () => null),
  createUserApiKey: mock(async () => null),
}))

mock.module("@/db/syncHistory", () => ({
  insertSyncHistory: mock(async (_trx: any, history: any) => {
    insertSyncHistoryCalls.push(history)
    return history
  }),
}))

const { handleMicrosoftOAuthChanges } = await import(
  "@/integrations/microsoft/sync"
)
const { getAppSyncJobs } = await import("@/db/syncJob")
const { getOAuthConnectorWithCredentials } = await import("@/db/connector")

const driveJob = {
  id: 2,
  workspaceId: 11,
  workspaceExternalId: "ws-ext-11",
  externalId: "job-ext-2",
  email: "oauth-drive@example.com",
  connectorId: 6,
  type: "microsoftDriveDeltaToken",
  status: SyncJobStatus.NotStarted,
  app: Apps.MicrosoftDrive,
  authType: AuthType.OAuth,
  config: {
    type: "microsoftDriveDeltaToken",
    driveToken: "drive-token",
    contactsToken: "",
    lastSyncedAt: new Date(),
  },
  lastRanOn: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
} as any

const outlookJob = {
  id: 3,
  workspaceId: 12,
  workspaceExternalId: "ws-ext-12",
  externalId: "job-ext-3",
  email: "oauth-outlook@example.com",
  connectorId: 7,
  type: "microsoftOutlookDeltaToken",
  status: SyncJobStatus.NotStarted,
  app: Apps.MicrosoftOutlook,
  authType: AuthType.OAuth,
  config: {
    type: "microsoftOutlookDeltaToken",
    deltaToken: "",
    lastSyncedAt: new Date(),
  },
  lastRanOn: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
} as any

describe("handleMicrosoftOAuthChanges error handling", () => {
  beforeEach(() => {
    insertSyncHistoryCalls = []
    ;(getOAuthConnectorWithCredentials as any).mockImplementation(async () => {
      throw new Error("oauth connector unavailable")
    })
  })

  test("records a zeroed failed MicrosoftDrive history when its OAuth connector cannot be loaded", async () => {
    ;(getAppSyncJobs as any).mockImplementation(async (db: any, app: Apps) =>
      app === Apps.MicrosoftDrive ? [driveJob] : [],
    )

    await handleMicrosoftOAuthChanges(
      {} as any,
      { data: { email: "oauth-drive@example.com" } } as any,
    )

    expect(insertSyncHistoryCalls).toHaveLength(1)
    const history = insertSyncHistoryCalls[0]
    expect(history.app).toBe(Apps.MicrosoftDrive)
    expect(history.authType).toBe(AuthType.OAuth)
    expect(history.status).toBe(SyncJobStatus.Failed)
    expect(history.dataAdded).toBe(0)
    expect(history.dataDeleted).toBe(0)
    expect(history.dataUpdated).toBe(0)
    expect(history.workspaceId).toBe(11)
    expect(history.workspaceExternalId).toBe("ws-ext-11")
  })

  test("records a zeroed failed MicrosoftOutlook history when its OAuth connector cannot be loaded", async () => {
    ;(getAppSyncJobs as any).mockImplementation(async (db: any, app: Apps) =>
      app === Apps.MicrosoftOutlook ? [outlookJob] : [],
    )

    await handleMicrosoftOAuthChanges(
      {} as any,
      { data: { email: "oauth-outlook@example.com" } } as any,
    )

    expect(insertSyncHistoryCalls).toHaveLength(1)
    const history = insertSyncHistoryCalls[0]
    expect(history.app).toBe(Apps.MicrosoftOutlook)
    expect(history.authType).toBe(AuthType.OAuth)
    expect(history.status).toBe(SyncJobStatus.Failed)
    expect(history.dataAdded).toBe(0)
    expect(history.dataDeleted).toBe(0)
    expect(history.dataUpdated).toBe(0)
    expect(history.workspaceId).toBe(12)
    expect(history.workspaceExternalId).toBe("ws-ext-12")
  })
})
