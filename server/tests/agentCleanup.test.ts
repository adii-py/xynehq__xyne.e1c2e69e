process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="


import { describe, expect, test, mock } from "bun:test"
import type { SelectAgent } from "@/db/agent"

mock.module("@/db/user", () => ({
  getPublicUserAndWorkspaceByEmail: mock(async () => []),
  getUserAndWorkspaceByEmail: mock(async () => []),
  getUserAndWorkspaceByOnlyEmail: mock(async () => []),
  getUserByEmail: mock(async () => [{ id: 42 }]),
  createUser: mock(async () => null),
  saveRefreshTokenToDB: mock(async () => undefined),
  deleteRefreshTokenFromDB: mock(async () => undefined),
  getUserById: mock(async () => null),
  getUserMetaData: mock(async () => null),
  getUsersByWorkspace: mock(async () => []),
  getAllLoggedInUsers: mock(async () => []),
  getAllIngestedUsers: mock(async () => []),
  updateUser: mock(async () => null),
  updateUserTimezone: mock(async () => null),
  getUserFromJWT: mock(async () => null),
  createUserApiKey: mock(async () => null),
}))

const { cleanUpAgentDb } = await import("@/db/agent")

interface UpdateCall {
  appIntegrations: unknown
  updatedAt: Date
}

// Builds a fake drizzle transaction where select() returns a fixed list of agents
// and update().set() records the update payload.
const createTrx = (
  agentsToReturn: SelectAgent[],
  updateCalls: UpdateCall[],
) => {
  return {
    select: () => ({
      from: () => ({
        where: async () => agentsToReturn,
      }),
    }),
    update: () => ({
      set: (data: UpdateCall) => ({
        where: async () => {
          updateCalls.push(data)
          return []
        },
      }),
    }),
  }
}

const agentWith = (name: string, appIntegrations: unknown): SelectAgent =>
  ({
    id: Math.floor(Math.random() * 1000) + 1,
    externalId: `ext-${name}`,
    name,
    userId: 42,
    workspaceId: 1,
    appIntegrations,
  }) as unknown as SelectAgent

describe("cleanUpAgentDb", () => {
  test("removes deleted knowledge base item ids from agent integrations", async () => {
    const updateCalls: UpdateCall[] = []
    const agentsToReturn = [
      agentWith("sales-agent", {
        knowledge_base: {
          itemIds: ["clf-1", "clf-2", "clf-3"],
          selectedAll: false,
        },
      }),
    ]
    const trx = createTrx(agentsToReturn, updateCalls)

    await cleanUpAgentDb(trx, ["clf-1", "clf-3"], "owner@example.com")

    expect(updateCalls).toHaveLength(1)
    expect(updateCalls[0].appIntegrations).toEqual({
      knowledge_base: { itemIds: ["clf-2"], selectedAll: false },
    })
    expect(updateCalls[0].updatedAt).toBeInstanceOf(Date)
  })

  test("drops the entire knowledge_base key when all referenced items are deleted", async () => {
    const updateCalls: UpdateCall[] = []
    const agentsToReturn = [
      agentWith("sales-agent", {
        knowledge_base: {
          itemIds: ["clf-7", "clf-8"],
          selectedAll: false,
        },
      }),
    ]
    const trx = createTrx(agentsToReturn, updateCalls)

    await cleanUpAgentDb(trx, ["clf-7", "clf-8"], "owner@example.com")

    expect(updateCalls).toHaveLength(1)
    expect(updateCalls[0].appIntegrations).toEqual({})
  })

  test("leaves unrelated agents untouched", async () => {
    const updateCalls: UpdateCall[] = []
    const agentsToReturn = [
      agentWith("other-agent", {
        knowledge_base: { itemIds: ["clf-99"], selectedAll: false },
      }),
      agentWith("clean-agent", ["gmail"] as any),
    ]
    const trx = createTrx(agentsToReturn, updateCalls)

    await cleanUpAgentDb(trx, ["clf-1"], "owner@example.com")

    expect(updateCalls).toHaveLength(0)
  })
})
