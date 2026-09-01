import { beforeAll, beforeEach, describe, expect, mock, test } from "bun:test"
import { HTTPException } from "hono/http-exception"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockLogger,
}

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  Subsystem: { Api: "Api", Db: "Db" },
}))

mock.module("@/config", () => ({
  default: { JwtPayloadKey: "jwtPayload" },
  JwtPayloadKey: "jwtPayload",
}))

mock.module("@/services/callNotifications", () => ({
  realtimeMessagingService: {},
  callNotificationService: {},
}))

// ---- mutable shared state ----
let replyRow: Record<string, unknown> | null = null
let userRows: Array<{ id: number }> = []
let updateCalls: Array<{ values: Record<string, unknown> }> = []

const findFirst = mock(async () => replyRow)
const getUserByEmailMock = mock(async () => userRows)

mock.module("@/db/client", () => ({
  db: {
    query: {
      threadReplies: {
        findFirst,
      },
    },
    update(table: unknown) {
      const builder: any = {
        set(values: Record<string, unknown>) {
          updateCalls.push({ values })
          builder.lastSet = values
          return builder
        },
        where() {
          const p: any = Promise.resolve([])
          p.returning = async () => {
            const merged = { ...(replyRow ?? {}), ...(builder.lastSet ?? {}) }
            return merged ? [merged] : []
          }
          return p
        },
      }
      return builder
    },
  },
}))

mock.module("@/db/user", () => ({
  getUserByEmail: getUserByEmailMock,
}))

let updateThreadReply: (c: unknown) => Promise<unknown>

beforeAll(async () => {
  ;({ updateThreadReply } = await import(
    `@/api/threads?updateThreadReplyTest=${Date.now()}`
  ))
})

beforeEach(() => {
  replyRow = null
  userRows = []
  updateCalls = []
  findFirst.mockClear()
  getUserByEmailMock.mockClear()
})

const messageContent = { root: { children: [] } }

function makeContext(
  opts: { email?: string; replyId?: number; body?: unknown } = {},
) {
  const { email = "user@example.com", replyId = 1, body } = opts
  return {
    get: (key: string) => (key === "jwtPayload" ? { sub: email } : undefined),
    req: {
      param: (name: string) => (name === "replyId" ? String(replyId) : undefined),
      json: async () => body ?? { messageContent },
    },
    json: (data: unknown) => data,
  }
}

describe("updateThreadReply", () => {
  test("owner can edit their own reply", async () => {
    userRows = [{ id: 1 }]
    replyRow = { id: 42, threadId: 7, senderId: 1 }

    const result = (await updateThreadReply(
      makeContext({
        email: "owner@example.com",
        replyId: 42,
        body: { messageContent: { root: { children: [{ type: "text" }] } } },
      }),
    )) as { success: boolean; reply: Record<string, unknown> }

    expect(result.success).toBe(true)
    expect(result.reply.isEdited).toBe(true)
    expect(result.reply.messageContent).toEqual({
      root: { children: [{ type: "text" }] },
    })

    const updateCall = updateCalls.find((c) => "isEdited" in c.values)
    expect(updateCall).toBeDefined()
    expect(updateCall!.values.isEdited).toBe(true)
  }, 120000)

  test("non-owner is forbidden from editing another user's reply", async () => {
    userRows = [{ id: 2 }]
    replyRow = { id: 42, threadId: 7, senderId: 1 }

    let err: unknown
    try {
      await updateThreadReply(
        makeContext({
          email: "intruder@example.com",
          replyId: 42,
          body: { messageContent },
        }),
      )
    } catch (e) {
      err = e
    }

    expect(err).toBeInstanceOf(HTTPException)
    const httpErr = err as HTTPException
    expect(httpErr.status).toBe(403)
    expect(httpErr.message).toContain("edit your own replies")
  }, 120000)

  test("returns 404 when the reply does not exist", async () => {
    userRows = [{ id: 1 }]
    replyRow = null

    let err: unknown
    try {
      await updateThreadReply(
        makeContext({
          email: "owner@example.com",
          replyId: 999,
          body: { messageContent },
        }),
      )
    } catch (e) {
      err = e
    }

    expect(err).toBeInstanceOf(HTTPException)
    const httpErr = err as HTTPException
    expect(httpErr.status).toBe(404)
    expect(httpErr.message).toContain("Reply not found")
  }, 120000)

  test("returns 404 when the current user cannot be found", async () => {
    userRows = []

    let err: unknown
    try {
      await updateThreadReply(
        makeContext({
          email: "unknown@example.com",
          replyId: 42,
          body: { messageContent },
        }),
      )
    } catch (e) {
      err = e
    }

    expect(err).toBeInstanceOf(HTTPException)
    const httpErr = err as HTTPException
    expect(httpErr.status).toBe(404)
    expect(httpErr.message).toContain("User not found")
  }, 120000)
})
