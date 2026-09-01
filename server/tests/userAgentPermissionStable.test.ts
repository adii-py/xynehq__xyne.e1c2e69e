import { describe, expect, test } from "bun:test"
import type { SelectUserAgentPermission } from "../db/schema"
import { UserAgentRole } from "../shared/types"
import {
  grantUserAgentPermission,
  revokeUserAgentPermission,
  checkUserAgentAccess,
} from "../db/userAgentPermission"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

type PermissionRow = SelectUserAgentPermission

const makeRow = (over: Partial<PermissionRow>): PermissionRow => ({
  id: 1,
  userId: 0,
  agentId: 0,
  role: UserAgentRole.Viewer,
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2025-01-01T00:00:00.000Z"),
  ...over,
})

function extractWhere(predicate: any): { user_id?: number; agent_id?: number } {
  const result: Record<string, number> = {}
  const cols: string[] = []
  const walk = (cc: any): void => {
    if (cc == null || typeof cc === "string") return
    const ctor = cc.constructor?.name
    if (ctor === "PgInteger") {
      cols.push(cc.name)
    } else if (ctor === "Param") {
      const key = cols.pop()
      if (key) result[key] = cc.value?.value ?? cc.value
    } else if (cc.queryChunks) {
      cc.queryChunks.forEach(walk)
    }
  }
  predicate?.queryChunks?.forEach(walk)
  return result
}

describe("grantUserAgentPermission (stable)", () => {
  test("inserts a permission and returns the parsed inserted row", async () => {
    const inserted = makeRow({
      id: 42,
      userId: 7,
      agentId: 9,
      role: UserAgentRole.Shared,
    })
    const trx = {
      insert() {
        return {
          values() {
            return {
              returning: async (): Promise<PermissionRow[]> => [inserted],
            }
          },
        }
      },
    }

    const result = await grantUserAgentPermission(trx as any, {
      userId: 7,
      agentId: 9,
      role: UserAgentRole.Shared,
    })

    expect(result.id).toBe(42)
    expect(result.userId).toBe(7)
    expect(result.agentId).toBe(9)
    expect(result.role).toBe(UserAgentRole.Shared)
  })
})

describe("revokeUserAgentPermission (stable)", () => {
  test("returns true when the delete affects a row", async () => {
    const trx = {
      delete() {
        return {
          where() {
            return { rowCount: 1 }
          },
        }
      },
    }
    const result = await revokeUserAgentPermission(trx as any, 3, 4)
    expect(result).toBe(true)
  })

  test("returns false when the delete affects no rows", async () => {
    const trx = {
      delete() {
        return {
          where() {
            return { rowCount: 0 }
          },
        }
      },
    }
    const result = await revokeUserAgentPermission(trx as any, 3, 4)
    expect(result).toBe(false)
  })

  test("deletes the matching (userId, agentId) permission from the store", async () => {
    const store: PermissionRow[] = [
      makeRow({ id: 1, userId: 10, agentId: 20, role: UserAgentRole.Editor }),
      makeRow({ id: 2, userId: 11, agentId: 21, role: UserAgentRole.Viewer }),
    ]
    const trx = {
      delete() {
        return {
          where(predicate: any) {
            const w = extractWhere(predicate)
            const idx = store.findIndex(
              (r) => r.userId === w.user_id && r.agentId === w.agent_id,
            )
            const removed = idx >= 0 ? store.splice(idx, 1).length : 0
            return { rowCount: removed }
          },
        }
      },
    }

    const result = await revokeUserAgentPermission(trx as any, 10, 20)
    expect(result).toBe(true)
    expect(store).toHaveLength(1)
    expect(store[0].userId).toBe(11)
    expect(store[0].agentId).toBe(21)
  })
})

describe("checkUserAgentAccess (stable)", () => {
  test("returns the matched permission for the user/agent pair", async () => {
    const row = makeRow({ userId: 5, agentId: 6, role: UserAgentRole.Editor })
    const trx = {
      select() {
        return {
          from() {
            return {
              where() {
                return [row]
              },
            }
          },
        }
      },
    }
    const result = await checkUserAgentAccess(trx as any, 5, 6)
    expect(result).not.toBeNull()
    expect(result!.userId).toBe(5)
    expect(result!.agentId).toBe(6)
    expect(result!.role).toBe(UserAgentRole.Editor)
  })
})
