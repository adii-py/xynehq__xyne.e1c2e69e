import { describe, expect, test, mock, beforeEach, afterEach } from "bun:test"
import { PgDialect } from "drizzle-orm/pg-core"
import { channels, channelMembers, channelMessages } from "@/db/schema"

// --- Mock shared infrastructure (I/O only) ---
const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockLogger,
}
mock.module("@/logger", () => ({ getLogger: () => mockLogger }))

let state: { channels: any[]; members: any[]; messages: any[] } = {
  channels: [],
  members: [],
  messages: [],
}
let captured: { where: any[]; orderBy: any[] } = { where: [], orderBy: [] }
let getUserByEmailImpl: (() => Promise<any[]>) | null = null

const buildDbMock = () => {
  let currentTable: any = null
  const db: any = {
    select: () => {
      currentTable = null
      const chain: any = {
        from: (t: any) => { currentTable = t; return chain },
        innerJoin: () => chain,
        leftJoin: () => chain,
        where: (w: any) => { captured.where.push({ table: currentTable, clause: w }); return chain },
        limit: () => chain,
        orderBy: (o: any) => { captured.orderBy.push({ table: currentTable, clause: o }); return chain },
        then: (resolve: any, reject: any) => {
          let tableKey: string
          if (currentTable === channels) tableKey = "channels"
          else if (currentTable === channelMembers) tableKey = "members"
          else tableKey = "messages"
          return Promise.resolve(state[tableKey]).then(resolve, reject)
        },
      }
      return chain
    },
  }
  return db
}

mock.module("@/db/client", () => ({ db: buildDbMock() }))
mock.module("@/db/user", () => ({
  getUserByEmail: (db: any, email: string) =>
    getUserByEmailImpl ? getUserByEmailImpl() : Promise.resolve([]),
}))

// Mock Hono context
const jwtKey = "jwtPayload"
const makeCtx = (payload: Record<string, unknown>, channelId?: string) => {
  let jsonBody: any
  return {
    get: (key: string) => (key === jwtKey ? payload : undefined),
    req: { query: (k: string) => (k === "channelId" ? channelId : undefined) },
    json: (body: any) => { jsonBody = body; return { __json: body } },
    __json: () => jsonBody,
  }
}

const dialect = new PgDialect()
const toSql = (clause: any) => dialect.sqlToQuery(clause, "where")
const toOrderSql = (clause: any) => dialect.sqlToQuery(clause, "orderBy")

const memberUser = { id: 55, workspaceId: 10, email: "member@example.com", name: "Member" }
const pinnedMsgs = [
  {
    id: 1, messageContent: { root: { children: [] } }, isEdited: false, isPinned: true,
    pinnedAt: new Date("2024-01-02T00:00:00Z"), createdAt: new Date("2024-01-01T00:00:00Z"),
    senderExternalId: "u-sender", senderName: "Sender", senderEmail: "s@x.com", senderPhotoLink: null,
    pinnedByExternalId: "u-pinner", pinnedByName: "Pinner",
  },
]

beforeEach(() => {
  state = { channels: [], members: [], messages: [] }
  captured = { where: [], orderBy: [] }
  getUserByEmailImpl = null
})

afterEach(() => {
  mock.restore()
})

describe("GetPinnedMessagesApi", () => {
  test("returns pinned messages for an existing channel member (no permission error)", async () => {
    getUserByEmailImpl = () => Promise.resolve([memberUser])
    state.channels = [{ id: 5, workspaceId: 10 }]
    state.members = [{ channelId: 5, userId: 55 }]
    state.messages = pinnedMsgs

    const mod = await import("@/api/channels")
    const ctx = makeCtx({ workspaceId: 10, sub: "member@example.com" }, "5")
    const res = await mod.GetPinnedMessagesApi(ctx as any)

    expect(res.__json.success).toBe(true)
    expect(res.__json.pinnedMessages).toHaveLength(1)
    expect(res.__json.pinnedMessages[0].id).toBe(1)
    expect(res.__json.pinnedMessages[0].sender.email).toBe("s@x.com")
  })

  test("rejects a non-member with 403 permission denied", async () => {
    getUserByEmailImpl = () => Promise.resolve([memberUser])
    state.channels = [{ id: 5, workspaceId: 10 }]
    state.members = [] // not a member
    state.messages = pinnedMsgs

    const mod = await import("@/api/channels")
    const ctx = makeCtx({ workspaceId: 10, sub: "member@example.com" }, "5")
    await expect(mod.GetPinnedMessagesApi(ctx as any)).rejects.toMatchObject({
      status: 403,
      message: "Must be a channel member to view pinned messages",
    })
  })

  test("queries only pinned, non-deleted messages ordered newest-first", async () => {
    getUserByEmailImpl = () => Promise.resolve([memberUser])
    state.channels = [{ id: 5, workspaceId: 10 }]
    state.members = [{ channelId: 5, userId: 55 }]
    state.messages = pinnedMsgs

    const mod = await import("@/api/channels")
    const ctx = makeCtx({ workspaceId: 10, sub: "member@example.com" }, "5")
    await mod.GetPinnedMessagesApi(ctx as any)

    const msgWhere = captured.where.find((c) => c.table === channelMessages)
    expect(msgWhere).toBeDefined()
    const whereQ = toSql(msgWhere.clause)
    expect(whereQ.sql).toContain('"is_pinned"')
    expect(whereQ.sql).toContain('"deleted_at" IS NULL')
    expect(whereQ.sql).not.toContain("IS NOT NULL")
    // must request pinned messages specifically (isPinned = true)
    expect(whereQ.params).toContain(true)

    const msgOrder = captured.orderBy.find((c) => c.table === channelMessages)
    expect(msgOrder).toBeDefined()
    expect(toOrderSql(msgOrder.clause).sql).toContain("desc")
    expect(toOrderSql(msgOrder.clause).sql).not.toContain("asc")
  })

  test("verifies the channel against the authenticated user's workspace", async () => {
    // Payload advertises workspace 1, but the user actually belongs to workspace 10
    getUserByEmailImpl = () => Promise.resolve([
      { ...memberUser, workspaceId: 10 },
    ])
    state.channels = [{ id: 5, workspaceId: 10 }]
    state.members = [{ channelId: 5, userId: 55 }]
    state.messages = pinnedMsgs

    const mod = await import("@/api/channels")
    const ctx = makeCtx({ workspaceId: 1, sub: "member@example.com" }, "5")
    await mod.GetPinnedMessagesApi(ctx as any)

    const channelWhere = captured.where.find((c) => c.table === channels)
    expect(channelWhere).toBeDefined()
    const whereQ = toSql(channelWhere.clause)
    expect(whereQ.sql).toContain('"workspace_id"')
    // Should use the user's real workspaceId (10), not the payload's (1)
    expect(whereQ.params).toContain(10)
  })
})
