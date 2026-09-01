import { describe, expect, test, mock, beforeAll } from "bun:test"
import { z } from "zod"
import { Apps, AuthType } from "@/shared/types"

let getAppSyncJobs: any
let getAppSyncJobsByEmail: any

// The sync-job query helpers depend on @/db/schema (which requires an
// encryption key and a live database at import time). The stable behavior under
// test is the query construction in server/db/syncJob.ts, so we mock the schema
// boundary and the transaction so no real database is touched.
mock.module("@/db/schema", () => {
  const selectSyncJobSchema = z.object({
    id: z.number(),
    email: z.string(),
    app: z.string(),
    authType: z.string(),
  })
  const syncJobs = {
    id: Symbol("id"),
    externalId: Symbol("externalId"),
    email: Symbol("email"),
    app: Symbol("app"),
    authType: Symbol("authType"),
    workspaceId: Symbol("workspaceId"),
  }
  return {
    selectSyncJobSchema,
    syncJobs,
  }
})

beforeAll(async () => {
  // Cache-bust the import so a fresh, real copy of the sync-job query helpers
  // is loaded regardless of which other modules were mocked elsewhere.
  const mod: any = await import(`@/db/syncJob?syncJobQueryTest=${Date.now()}-${Math.random()}`)
  getAppSyncJobs = mod.getAppSyncJobs
  getAppSyncJobsByEmail = mod.getAppSyncJobsByEmail
})

const buildTrx = (rows: any[], seenWhere: unknown[]) => ({
  select: () => ({
    from: () => ({
      where: (cond: unknown) => {
        seenWhere.push(cond)
        return Promise.resolve(rows)
      },
    }),
  }),
})

const fixture = [
  {
    id: 1,
    email: "alice@example.com",
    app: Apps.Gmail,
    authType: AuthType.OAuth,
  },
  {
    id: 2,
    email: "alice@example.com",
    app: Apps.GoogleDrive,
    authType: AuthType.ServiceAccount,
  },
  {
    id: 3,
    email: "bob@example.com",
    app: Apps.Gmail,
    authType: AuthType.OAuth,
  },
]

describe("sync job query helpers", () => {
  test("getAppSyncJobsByEmail returns parsed sync jobs for the scoped query", async () => {
    const seenWhere: unknown[] = []
    const rows = await getAppSyncJobsByEmail(
      buildTrx(fixture, seenWhere) as any,
      Apps.Gmail,
      AuthType.OAuth,
      "alice@example.com",
    )

    expect(seenWhere.length).toBeGreaterThan(0)
    expect(rows).toHaveLength(3)
    expect(rows.map((row: any) => row.email)).toEqual([
      "alice@example.com",
      "alice@example.com",
      "bob@example.com",
    ])
    expect(rows[0].app).toBe(Apps.Gmail)
    expect(rows[0].authType).toBe(AuthType.OAuth)
  })

  test("getAppSyncJobs returns parsed sync jobs for the app+authType query", async () => {
    const seenWhere: unknown[] = []
    const rows = await getAppSyncJobs(
      buildTrx(fixture, seenWhere) as any,
      Apps.GoogleDrive,
      AuthType.ServiceAccount,
    )

    expect(seenWhere.length).toBeGreaterThan(0)
    expect(rows).toHaveLength(3)
    expect(rows[1].app).toBe(Apps.GoogleDrive)
    expect(rows[1].authType).toBe(AuthType.ServiceAccount)
  })

  test("a malformed sync job row fails schema validation", async () => {
    const badRows = [{ id: "not-a-number", email: "x@y.com" }]
    const seenWhere: unknown[] = []
    expect(
      getAppSyncJobsByEmail(
        buildTrx(badRows, seenWhere) as any,
        Apps.Gmail,
        AuthType.OAuth,
        "x@y.com",
      ),
    ).rejects.toThrow()
  })
})
