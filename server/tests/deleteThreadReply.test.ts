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

let deleteThreadReply: (c: unknown) => Promise<unknown>

beforeAll(async () => {
  ;({ deleteThreadReply } = await import(
    `@/api/threads?deleteThreadReplyTest=${Date.now()}`
  ))
})

beforeEach(() => {
  replyRow = null
  userRows = []
  updateCalls = []
  findFirst.mockClear()
  getUserByEmailMock.mockClear()
})

function makeContext(opts: { email?: string; replyId?: number } = {}) {
  const { email = "user@example.com", replyId = 1 } = opts
  return {
    get: (key: string) => (key === "jwtPayload" ? { sub: email } : undefined),
    req: {
      param: (name: string) => (name === "replyId" ? String(replyId) : undefined),
    },
    json: (data: unknown) => data,
  }
}

function renderReplyCount(value: unknown): string {
  const seen = new WeakSet()
  const frags: string[] = []
  const collect = (chunk: unknown): void => {
    if (chunk == null || typeof chunk !== "object") {
      if (typeof chunk === "string") frags.push(chunk)
      return
    }
    if (seen.has(chunk as object)) return
    seen.add(chunk as object)
    const a = chunk as any
    if (Array.isArray(a.queryChunks)) {
      for (const c of a.queryChunks) collect(c)
    } else if (Array.isArray(a)) {
      for (const c of a) collect(c)
    } else if ("value" in a) {
      collect(a.value)
    }
  }
  collect((value as any)?.queryChunks)
  return frags.join("")
}

describe("deleteThreadReply", () => {
  test("owner can delete their own reply", async () => {
    userRows = [{ id: 1 }]
    replyRow = { id: 42, threadId: 7, senderId: 1 }

    const result = (await deleteThreadReply(
      makeContext({ email: "owner@example.com", replyId: 42 }),
    )) as { success: boolean }

    expect(result.success).toBe(true)

    const softDeleteCall = updateCalls.find((c) => "deletedAt" in c.values)
    const threadCall = updateCalls.find((c) => "replyCount" in c.values)
    expect(softDeleteCall).toBeDefined()
    expect(softDeleteCall!.values.deletedAt).toBeInstanceOf(Date)
    expect(threadCall).toBeDefined()
  }, 120000)

  test("non-owner is forbidden from deleting another user's reply", async () => {
    userRows = [{ id: 2 }]
    replyRow = { id: 42, threadId: 7, senderId: 1 }

    let err: unknown
    try {
      await deleteThreadReply(
        makeContext({ email: "intruder@example.com", replyId: 42 }),
      )
    } catch (e) {
      err = e
    }

    expect(err).toBeInstanceOf(HTTPException)
    const httpErr = err as HTTPException
    expect(httpErr.status).toBe(403)
    expect(httpErr.message).toContain("your own replies")
  }, 120000)

  test("deleting a reply decrements the thread reply count", async () => {
    userRows = [{ id: 1 }]
    replyRow = { id: 42, threadId: 7, senderId: 1 }

    await deleteThreadReply(
      makeContext({ email: "owner@example.com", replyId: 42 }),
    )

    const threadCall = updateCalls.find((c) => "replyCount" in c.values)
    expect(threadCall).toBeDefined()
    const rendered = renderReplyCount(threadCall!.values.replyCount)
    expect(rendered).toContain("- 1")
    expect(rendered).not.toContain("+ 1")
  }, 120000)

  test("soft delete does not touch the reply updatedAt field", async () => {
    userRows = [{ id: 1 }]
    replyRow = { id: 42, threadId: 7, senderId: 1 }

    await deleteThreadReply(
      makeContext({ email: "owner@example.com", replyId: 42 }),
    )

    const softDeleteCall = updateCalls.find((c) => "deletedAt" in c.values)
    expect(softDeleteCall).toBeDefined()
    expect(softDeleteCall!.values).not.toHaveProperty("updatedAt")
    expect(softDeleteCall!.values.deletedAt).toBeInstanceOf(Date)
  }, 120000)
})
