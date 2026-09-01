import { describe, expect, test } from "bun:test"
import type { SelectUserAgentPermission } from "../db/schema"
import { UserAgentRole } from "../shared/types"
import { updateUserAgentPermission } from "../db/userAgentPermission"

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

interface TrxHandle {
  trx: unknown
  store: PermissionRow[]
}

// Serializes a drizzle and(eq(...), eq(...)) predicate into {user_id, agent_id}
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

function createTrx(rows: PermissionRow[]): TrxHandle {
  const store: PermissionRow[] = rows.map((r) => ({ ...r }))
  const trx = {
    update() {
      let values: { role?: string; updatedAt?: Date } = {}
      const builder = {
        set(v: { role?: string; updatedAt?: Date }) {
          values = v
          return builder
        },
        where(predicate: any) {
          return {
            returning: async (): Promise<PermissionRow[]> => {
              const w = extractWhere(predicate)
              const idx = store.findIndex(
                (r) => r.userId === w.user_id && r.agentId === w.agent_id,
              )
              if (idx === -1) return []
              const next = {
                ...store[idx],
                role: (values.role ?? store[idx].role) as UserAgentRole,
                updatedAt: values.updatedAt ?? store[idx].updatedAt,
              }
              store[idx] = next
              return [next]
            },
          }
        },
      }
      return builder
    },
  }
  return { trx, store }
}

describe("updateUserAgentPermission targets the correct user/agent row", () => {
  test("updates the requested (userId, agentId) permission, not the transposed pair", async () => {
    const { trx, store } = createTrx([
      makeRow({ id: 1, userId: 1, agentId: 2, role: UserAgentRole.Viewer }),
      makeRow({ id: 2, userId: 2, agentId: 1, role: UserAgentRole.Shared }),
    ])

    const result = await updateUserAgentPermission(
      trx as any,
      1,
      2,
      UserAgentRole.Editor,
    )

    expect(result).not.toBeNull()
    expect(result!.userId).toBe(1)
    expect(result!.agentId).toBe(2)
    expect(result!.role).toBe(UserAgentRole.Editor)

    // Only the (1,2) row is modified; the transposed (2,1) row is untouched.
    const target = store.find((r) => r.userId === 1 && r.agentId === 2)!
    expect(target.role).toBe(UserAgentRole.Editor)
    const other = store.find((r) => r.userId === 2 && r.agentId === 1)!
    expect(other.role).toBe(UserAgentRole.Shared)
  })

  test("returns null and changes nothing when the exact permission row is absent", async () => {
    // Only the transposed (2,1) row exists; requesting (1,2) must not match it.
    const { trx, store } = createTrx([
      makeRow({ id: 9, userId: 2, agentId: 1, role: UserAgentRole.Viewer }),
    ])

    const result = await updateUserAgentPermission(
      trx as any,
      1,
      2,
      UserAgentRole.Owner,
    )

    expect(result).toBeNull()
    const untouched = store.find((r) => r.userId === 2 && r.agentId === 1)!
    expect(untouched.role).toBe(UserAgentRole.Viewer)
  })
})
