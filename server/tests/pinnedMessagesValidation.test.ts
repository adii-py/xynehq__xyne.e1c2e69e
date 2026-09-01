import { describe, expect, test, mock, beforeEach, afterEach } from "bun:test"

// --- Mock shared I/O infrastructure (required to import the channels module) ---
const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockLogger,
}
mock.module("@/logger", () => ({ getLogger: () => mockLogger }))
mock.module("@/db/client", () => ({ db: { select: () => ({}) } }))
mock.module("@/db/user", () => ({
  getUserByEmail: () => Promise.resolve([]),
}))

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

beforeEach(() => {})
afterEach(() => {
  mock.restore()
})

describe("getPinnedMessagesSchema (input validation, unchanged by fix)", () => {
  test("accepts a valid positive integer channelId", async () => {
    const { getPinnedMessagesSchema } = await import("@/api/channels")
    const result = getPinnedMessagesSchema.safeParse({ channelId: 42 })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.channelId).toBe(42)
  })

  test("rejects zero, negative, and fractional channelIds", async () => {
    const { getPinnedMessagesSchema } = await import("@/api/channels")
    expect(getPinnedMessagesSchema.safeParse({ channelId: 0 }).success).toBe(false)
    expect(getPinnedMessagesSchema.safeParse({ channelId: -1 }).success).toBe(false)
    expect(getPinnedMessagesSchema.safeParse({ channelId: 3.5 }).success).toBe(false)
  })

  test("rejects missing channelId query param", async () => {
    const { getPinnedMessagesSchema } = await import("@/api/channels")
    expect(getPinnedMessagesSchema.safeParse({ channelId: undefined }).success).toBe(false)
  })
})

describe("GetPinnedMessagesApi (workspace-required guard, unchanged by fix)", () => {
  test("returns 400 when the JWT payload has no workspaceId", async () => {
    const mod = await import("@/api/channels")
    const ctx = makeCtx({ sub: "member@example.com" }, "5")
    await expect(mod.GetPinnedMessagesApi(ctx as any)).rejects.toMatchObject({
      status: 400,
      message: "Workspace ID is required",
    })
  })

  test("returns 404 when the requesting user does not exist", async () => {
    // getUserByEmail is mocked to return [] by default in this file
    const mod = await import("@/api/channels")
    const ctx = makeCtx({ workspaceId: 10, sub: "ghost@example.com" }, "5")
    await expect(mod.GetPinnedMessagesApi(ctx as any)).rejects.toMatchObject({
      status: 404,
      message: "User not found",
    })
  })
})
