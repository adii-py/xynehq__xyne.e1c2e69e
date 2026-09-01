process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="


import { describe, expect, test, mock } from "bun:test"
import type { SelectAgent } from "@/db/agent"

mock.module("@/db/user", () => ({
  getPublicUserAndWorkspaceByEmail: mock(async () => []),
  getUserAndWorkspaceByEmail: mock(async () => []),
  getUserAndWorkspaceByOnlyEmail: mock(async () => []),
  getUserByEmail: mock(async () => [{ id: 1 }]),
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

const { removeAppIntegrationFromAllAgents, getAgentsByDataSourceId } =
  await import("@/db/agent")

interface UpdateCall {
  appIntegrations: unknown
  updatedAt: Date
}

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
    id: 1,
    externalId: `ext-${name}`,
    name,
    userId: 1,
    workspaceId: 1,
    appIntegrations,
  }) as unknown as SelectAgent

describe("removeAppIntegrationFromAllAgents", () => {
  test("removes the named app integration from matching agents", async () => {
    const updateCalls: UpdateCall[] = []
    const agentsToReturn = [
      agentWith("a", ["gmail", "drive"]),
      agentWith("b", ["slack"]),
    ]
    const trx = createTrx(agentsToReturn, updateCalls)

    await removeAppIntegrationFromAllAgents(trx, "gmail")

    expect(updateCalls).toHaveLength(2)
    expect(updateCalls[0].appIntegrations).toEqual(["drive"])
    expect(updateCalls[1].appIntegrations).toEqual(["slack"])
    expect(updateCalls[0].updatedAt).toBeInstanceOf(Date)
  })

  test("does nothing when no agents match", async () => {
    const updateCalls: UpdateCall[] = []
    const trx = createTrx([], updateCalls)

    await removeAppIntegrationFromAllAgents(trx, "gmail")

    expect(updateCalls).toHaveLength(0)
  })
})

describe("getAgentsByDataSourceId", () => {
  test("returns the agents referencing a data source", async () => {
    const updateCalls: UpdateCall[] = []
    const agentsToReturn = [
      agentWith("a", ["drive"]),
      agentWith("b", ["gmail"]),
    ]
    const trx = createTrx(agentsToReturn, updateCalls)

    const result = await getAgentsByDataSourceId(trx, "drive")

    expect(result).toEqual(agentsToReturn)
  })
})
