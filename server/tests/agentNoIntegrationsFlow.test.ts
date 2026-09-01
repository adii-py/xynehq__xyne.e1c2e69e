process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="


import { describe, expect, test, mock } from "bun:test"
import type { SelectAgent } from "@/db/agent"

// The @/api/chat/agents module pulls in @/db/user, so provide a full mock.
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

const { checkAgentWithNoIntegrations } = await import("@/api/chat/agents")

const agentWith = (
  appIntegrations: SelectAgent["appIntegrations"],
): SelectAgent =>
  ({ appIntegrations } as unknown as SelectAgent)

describe("checkAgentWithNoIntegrations", () => {
  test("returns true for an agent with no app integrations configured", () => {
    expect(checkAgentWithNoIntegrations(agentWith({}))).toBe(true)
    // agent whose appIntegrations field is unset
    expect(
      checkAgentWithNoIntegrations({} as unknown as SelectAgent),
    ).toBe(true)
    expect(checkAgentWithNoIntegrations(null)).toBe(true)
  })

  test("returns false when an integration is fully selected (selectedAll)", () => {
    expect(
      checkAgentWithNoIntegrations(
        agentWith({
          gmail: { itemIds: [], selectedAll: true },
        }),
      ),
    ).toBe(false)
  })

  test("returns false when an integration references specific items", () => {
    expect(
      checkAgentWithNoIntegrations(
        agentWith({
          drive: { itemIds: ["clf-123"], selectedAll: false },
        }),
      ),
    ).toBe(false)
  })

  test("returns true when all configured connections are unselected/empty", () => {
    expect(
      checkAgentWithNoIntegrations(
        agentWith({
          gmail: { itemIds: [], selectedAll: false },
          drive: { itemIds: [], selectedAll: false },
        }),
      ),
    ).toBe(true)
  })
})
