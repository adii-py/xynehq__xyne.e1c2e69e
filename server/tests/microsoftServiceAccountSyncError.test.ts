import { beforeEach, describe, expect, mock, test } from "bun:test"
import { Apps, AuthType, SyncJobStatus } from "@/shared/types"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.MICROSOFT_CLIENT_ID ??= "test-client-id"
process.env.MICROSOFT_CLIENT_SECRET ??= "test-client-secret"

// ---------------------------------------------------------------------------
// Module mocks: only I/O is mocked (db, logger). Behavior is exercised through
// the real exported handler handleMicrosoftServiceAccountChanges().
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

const { handleMicrosoftServiceAccountChanges } = await import(
  "@/integrations/microsoft/sync"
)
const { getAppSyncJobs } = await import("@/db/syncJob")
const { getMicrosoftAuthConnectorWithCredentials } = await import(
  "@/db/connector"
)

const sharepointJob = {
  id: 1,
  workspaceId: 10,
  workspaceExternalId: "ws-ext-10",
  externalId: "job-ext-1",
  email: "user@example.com",
  connectorId: 5,
  type: "microsoftSharepointDeltaTokens",
  status: SyncJobStatus.NotStarted,
  app: Apps.MicrosoftSharepoint,
  authType: AuthType.ServiceAccount,
  config: {
    type: "microsoftSharepointDeltaTokens",
    deltaLinks: {},
    lastSyncedAt: new Date(),
  },
  lastRanOn: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
} as any

function expectZeroedFailedHistory(history: Record<string, unknown>) {
  expect(history.dataAdded).toBe(0)
  expect(history.dataDeleted).toBe(0)
  expect(history.dataUpdated).toBe(0)
  expect(history.status).toBe(SyncJobStatus.Failed)
  expect(history.app).toBe(Apps.MicrosoftSharepoint)
  expect(history.authType).toBe(AuthType.ServiceAccount)
  expect(history.workspaceId).toBe(10)
  expect(history.workspaceExternalId).toBe("ws-ext-10")
}

describe("handleMicrosoftServiceAccountChanges error handling", () => {
  beforeEach(() => {
    insertSyncHistoryCalls = []
    ;(getAppSyncJobs as any).mockImplementation(async () => [sharepointJob])
  })

  test("records a zeroed failed sync history when the connector cannot be loaded", async () => {
    ;(getMicrosoftAuthConnectorWithCredentials as any).mockImplementation(
      async () => {
        throw new Error("connector missing")
      },
    )

    // The handler must swallow the per-job failure and still complete.
    await expect(
      handleMicrosoftServiceAccountChanges(),
    ).resolves.toBeUndefined()

    expect(insertSyncHistoryCalls).toHaveLength(1)
    const history = insertSyncHistoryCalls[0]
    expectZeroedFailedHistory(history)
    expect(history.errorMessage).toContain("connector missing")
  })

  test("records a zeroed failed sync history when connector credentials are invalid JSON", async () => {
    ;(getMicrosoftAuthConnectorWithCredentials as any).mockImplementation(
      async () => ({ id: 5, credentials: "not-valid-json{{" }),
    )

    await expect(
      handleMicrosoftServiceAccountChanges(),
    ).resolves.toBeUndefined()

    expect(insertSyncHistoryCalls).toHaveLength(1)
    const history = insertSyncHistoryCalls[0]
    expectZeroedFailedHistory(history)
    // JSON.parse of the bogus credentials happens inside the handler and must be
    // recorded as the failure reason rather than crashing the sync loop.
    expect(history.errorMessage).toContain("JSON Parse error")
  })
})
