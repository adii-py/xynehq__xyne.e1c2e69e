import { describe, expect, test, mock } from "bun:test"

mock.module("@/logger", () => ({
  getLogger: () => ({
    child: () => ({
      error: () => {},
      info: () => {},
      warn: () => {},
      debug: () => {},
    }),
  }),
}))

import { getAppSyncJobs, getAppSyncJobsByEmail } from "@/db/syncJob"

// Minimal valid sync-job row matching the select-sync-job schema so the
// helper's zod parse does not reject it.
function baseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    workspaceId: 1,
    externalId: "ext-1",
    workspaceExternalId: "ws-ext-1",
    email: "user@example.com",
    connectorId: 10,
    type: "ChangeToken",
    status: "Successful",
    app: "google-drive",
    authType: "oauth",
    config: { type: "updatedAt", updatedAt: new Date("2025-01-01T00:00:00.000Z") },
    lastRanOn: new Date("2025-01-01T00:00:00.000Z"),
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    updatedAt: new Date("2025-01-01T00:00:00.000Z"),
    deletedAt: null,
    ...overrides,
  }
}

// A trx stub whose select().from().where(...) chain resolves with the rows
// the caller supplied, simulating the rows the persistent store returns.
function mockTrx(rows: Array<Record<string, unknown>>) {
  return {
    select() {
      return {
        from() {
          return {
            where: async () => rows,
          }
        },
      }
    },
  } as never
}

describe("sync job db lookups", () => {
  test("getAppSyncJobsByEmail returns the parsed sync job for a matching app/authType/email", async () => {
    const rows = [
      baseRow({
        id: 7,
        email: "user@example.com",
        app: "google-drive",
        authType: "oauth",
        externalId: "ext-drive-1",
      }),
    ]
    const result = await getAppSyncJobsByEmail(
      mockTrx(rows),
      "google-drive" as never,
      "oauth" as never,
      "user@example.com",
    )
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe(7)
    expect(result[0].externalId).toBe("ext-drive-1")
    expect(result[0].email).toBe("user@example.com")
    expect(result[0].app).toBe("google-drive")
    expect(result[0].authType).toBe("oauth")
  })

  test("getAppSyncJobs returns an empty list when no sync jobs match", async () => {
    const result = await getAppSyncJobs(
      mockTrx([]),
      "google-drive" as never,
      "oauth" as never,
    )
    expect(result).toEqual([])
  })
})
