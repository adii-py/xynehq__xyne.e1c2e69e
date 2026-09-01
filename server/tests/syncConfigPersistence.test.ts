import { describe, test, expect } from "bun:test"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

function makeTrx() {
  return {
    insert() {
      return {
        values(row: any) {
          return {
            returning: async () => {
              return [{ ...row, id: 1, createdAt: new Date(), updatedAt: new Date(), lastRanOn: new Date(), deletedAt: null }]
            },
          }
        },
      }
    },
  }
}

describe("sync config persistence (stable sibling variants)", () => {
  test("persists a default change-token config and preserves its token", async () => {
    const { insertSyncJob } = await import("@/db/syncJob")
    const { Apps, AuthType, SyncJobStatus } = await import("@/shared/types")
    const { SyncCron, SyncConfigSchema } = await import("@/types")
    const job = await insertSyncJob(makeTrx(), {
      workspaceId: 5,
      workspaceExternalId: "ws-x",
      email: "u@example.com",
      connectorId: 3,
      type: SyncCron.ChangeToken,
      status: SyncJobStatus.NotStarted,
      app: Apps.GoogleDrive,
      authType: AuthType.OAuth,
      config: { token: "default-token-abc", lastSyncedAt: new Date().toISOString() },
    })
    expect((job.config as any).token).toBe("default-token-abc")
    expect(SyncConfigSchema.safeParse(job.config).success).toBe(true)
  })

  test("persists an updatedAt full-sync config with its type discriminator", async () => {
    const { insertSyncHistory } = await import("@/db/syncHistory")
    const { Apps, AuthType, SyncJobStatus } = await import("@/shared/types")
    const { SyncCron, SyncConfigSchema } = await import("@/types")
    const history = await insertSyncHistory(makeTrx(), {
      workspaceId: 5,
      workspaceExternalId: "ws-x",
      dataAdded: 0,
      dataUpdated: 10,
      dataDeleted: 0,
      summary: { description: "updated 10 users" },
      errorMessage: "",
      app: Apps.GoogleWorkspace,
      status: SyncJobStatus.Successful,
      authType: AuthType.ServiceAccount,
      config: { type: "updatedAt", updatedAt: new Date().toISOString() },
      type: SyncCron.FullSync,
      lastRanOn: new Date(),
    })
    expect((history.config as any).type).toBe("updatedAt")
    expect(SyncConfigSchema.safeParse(history.config).success).toBe(true)
  })
})
