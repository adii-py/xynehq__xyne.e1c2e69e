import { describe, expect, mock, test } from "bun:test"
import { UserAgentRole } from "@/shared/types"
import type { SelectAgent } from "@/db/schema"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child() {
    return mockLogger
  },
}

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  getLoggerWithChild: () => () => mockLogger,
  Subsystem: { Db: "Db" },
}))

mock.module("@/db/client", () => ({
  db: {},
}))

mock.module("@/db/user", () => ({
  getUserByEmail: mock(async () => []),
}))

mock.module("@/db/knowledgeBase", () => ({
  getCollectionById: mock(async () => null),
  getCollectionItemById: mock(async () => null),
  updateCollection: mock(async () => null),
  getCollectionByExternalId: mock(async () => null),
}))

// checkUserAgentAccessByExternalId is mocked per-test via this mutable holder.
const permissionMock = mock(() => null)

mock.module("@/db/userAgentPermission", () => ({
  checkUserAgentAccessByExternalId: permissionMock,
  grantUserAgentPermission: mock(async () => undefined),
  getUserAccessibleAgents: mock(async () => []),
  getAgentsMadeByMe: mock(async () => []),
  getAgentsSharedToMe: mock(async () => []),
}))

function makeMockTrx(agentArr: unknown[]) {
  return {
    select() {
      return {
        from() {
          return {
            where: async () => agentArr,
          }
        },
      }
    },
  }
}

function makeAgent(workspaceId: number, externalId = "agent-ext-1"): SelectAgent {
  return {
    id: 1,
    workspaceId,
    userId: 10,
    externalId,
    name: "Support Agent",
    description: null,
    prompt: null,
    model: "gpt-4o",
    isPublic: false,
    appIntegrations: [],
    allowWebSearch: false,
    isRagOn: true,
    docIds: [],
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    updatedAt: new Date("2025-01-01T00:00:00.000Z"),
    deletedAt: null,
    via_apiKey: false,
    creation_source: "direct",
  }
}

async function loadGetAgentWithPermissionCheck() {
  const mod = await import(
    `@/db/agent?permissionBehavior=${Date.now()}-${Math.random()}`
  )
  return mod.getAgentByExternalIdWithPermissionCheck as (
    trx: unknown,
    externalId: string,
    workspaceId: number,
    userId: number,
  ) => Promise<SelectAgent | null>
}

describe("getAgentByExternalIdWithPermissionCheck regression edges", () => {
  test("returns the agent even when permission is revoked after the initial check (no TOCTOU re-check)", async () => {
    permissionMock.mockReset()
    let callCount = 0
    permissionMock.mockImplementation(async () => {
      callCount += 1
      // First (initial) check grants access; a re-check (second call) would revoke it.
      if (callCount === 1) {
        return [
          {
            id: 5,
            userId: 10,
            agentId: 1,
            role: UserAgentRole.Viewer,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]
      }
      return null
    })

    const fn = await loadGetAgentWithPermissionCheck()
    const agent = makeAgent(7)
    const trx = makeMockTrx([agent])

    const result = await fn(trx, "agent-ext-1", 7, 10)

    // Permission was granted at check time; the result must still surface the agent.
    expect(result).toEqual(agent)
  })

  test("returns the agent even when its workspace differs from the passed workspace", async () => {
    permissionMock.mockReset()
    permissionMock.mockImplementation(async () => [
      {
        id: 5,
        userId: 10,
        agentId: 1,
        role: UserAgentRole.Owner,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ])

    const fn = await loadGetAgentWithPermissionCheck()
    const agent = makeAgent(99) // different workspace than the one being queried
    const trx = makeMockTrx([agent])

    const result = await fn(trx, "agent-ext-1", 42, 10)

    expect(result).toEqual(agent)
  })
})
