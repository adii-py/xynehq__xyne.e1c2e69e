import { describe, test, expect, mock } from "bun:test"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const syncHistoryConfigs: any[] = []
const syncJobApps: { app: string; config: any }[] = []
let failUsersList = false

function makeTrx() {
  return {
    update: () => ({ set: () => ({ where: async () => {} }) }),
  }
}

mock.module("@/server", () => ({ wsConnections: new Map() }))
mock.module("@/db/client", () => ({
  db: { transaction: async (cb: any) => cb(makeTrx()) },
}))
mock.module("@/db/syncJob", () => ({
  getAppSyncJobs: async () => [
    { id: 1, workspaceId: 5, workspaceExternalId: "ws-x" },
  ],
  insertSyncJob: async (trx: any, job: any) => {
    syncJobApps.push({ app: job.app, config: job.config })
    return job
  },
  updateSyncJob: async (trx: any, id: number, data: any) => data,
}))
mock.module("@/db/connector", () => ({
  getConnector: async () => ({
    workspaceId: 5,
    externalId: "conn-x",
    credentials: JSON.stringify({ client_email: "svc@example.com", private_key: "fake-key" }),
    subject: "admin@example.com",
  }),
  getOAuthConnectorWithCredentials: async () => ({
    id: 3,
    workspaceId: 5,
    workspaceExternalId: "ws-x",
    externalId: "conn-x",
    oauthCredentials: { accessToken: "at" },
  }),
}))
mock.module("@/db/workspace", () => ({
  getWorkspaceByEmail: async () => ({ domain: "example.com" }),
}))
mock.module("@/search/vespa", () => ({
  insert: async () => {},
  insertDocument: async () => {},
  insertUser: async () => {},
}))
mock.module("@/queue", () => ({ SaaSQueue: "saa-sync" }))
mock.module("@/integrations/google/gmail", () => ({
  handleGmailIngestion: async () => "history-id",
}))
mock.module("googleapis", () => ({
  google: {
    auth: {
      OAuth2: class {
        setCredentials() {}
      },
    },
    admin: () => ({
      users: {
        list: async () => {
          if (failUsersList) throw new Error("google admin down")
          return { data: { users: [{ id: "u1", primaryEmail: "a@example.com" }] } }
        },
      },
    }),
    drive: () => ({
      files: { list: async () => ({ data: { files: [], nextPageToken: "" } }) },
      changes: { getStartPageToken: async () => ({ data: { startPageToken: "start-tok" } }) },
    }),
    people: () => ({
      people: { connections: { list: async () => ({ data: { nextSyncToken: "ct", nextPageToken: "", connections: [] } }) } },
      otherContacts: { list: async () => ({ data: { nextSyncToken: "oct", nextPageToken: "", otherContacts: [] } }) },
    }),
  },
  JWT: class { constructor() {} },
}))
mock.module("@/db/syncHistory", () => ({
  insertSyncHistory: async (trx: any, history: any) => {
    syncHistoryConfigs.push(history.config)
    return history
  },
}))

function makeWorkspaceJob() {
  return { name: "sync-google-workspace", id: "job-1", data: { connectorId: 7 } }
}
function makeOAuthJob() {
  return {
    name: "oauth-sync",
    id: "job-2",
    data: { connectorId: 3, app: "google", externalId: "x", authType: "oauth", email: "a@example.com" },
  }
}

describe("google ingestion config fail-to-pass", () => {
  test("workspace success persists typed updatedAt config", async () => {
    const mod = await import("@/integrations/google/index")
    const { SyncConfigSchema } = await import("@/types")
    await mod.syncGoogleWorkspace({ fail: async () => {} }, makeWorkspaceJob())
    expect(syncHistoryConfigs).toHaveLength(1)
    const parsed = SyncConfigSchema.safeParse(syncHistoryConfigs[0])
    expect(parsed.success).toBe(true)
    if (parsed.success) expect(parsed.data.type).toBe("updatedAt")
  })

  test("oauth ingestion persists typed drive and gmail change token configs", async () => {
    const mod = await import("@/integrations/google/index")
    const { SyncConfigSchema } = await import("@/types")
    await mod.handleGoogleOAuthIngestion({ fail: async () => {}, complete: async () => {} }, makeOAuthJob())
    const drive = syncJobApps.find((j) => j.app === "google-drive")
    const gmail = syncJobApps.find((j) => j.app === "gmail")
    expect(drive).toBeDefined()
    expect(gmail).toBeDefined()
    expect(SyncConfigSchema.safeParse(drive!.config).success).toBe(true)
    expect(SyncConfigSchema.safeParse(gmail!.config).success).toBe(true)
    expect((drive!.config as any).type).toBe("googleDriveChangeToken")
    expect((gmail!.config as any).type).toBe("gmailChangeToken")
  })

  test("workspace error path persists typed updatedAt config", async () => {
    const mod = await import("@/integrations/google/index")
    const { SyncConfigSchema } = await import("@/types")
    failUsersList = true
    let threw = false
    try {
      await mod.syncGoogleWorkspace(
        { fail: async () => {}, complete: async () => {} },
        { name: "sync-google-workspace", id: "job-3", data: { connectorId: 7 } },
      )
    } catch (e) {
      threw = true
    }
    expect(threw).toBe(true)
    const errConfig = syncHistoryConfigs[syncHistoryConfigs.length - 1]
    const parsed = SyncConfigSchema.safeParse(errConfig)
    expect(parsed.success).toBe(true)
    if (parsed.success) expect(parsed.data.type).toBe("updatedAt")
  })
})
