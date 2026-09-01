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

const permissionMock = mock(async () => [
  {
    id: 5,
    userId: 10,
    agentId: 3,
    role: UserAgentRole.Owner,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
])

mock.module("@/db/userAgentPermission", () => ({
  checkUserAgentAccessByExternalId: permissionMock,
  grantUserAgentPermission: mock(async () => undefined),
  getUserAccessibleAgents: mock(async () => []),
  getAgentsMadeByMe: mock(async () => []),
  getAgentsSharedToMe: mock(async () => []),
}))

function makeSelectTrx<T>(rows: T[]) {
  return {
    select() {
      return {
        from() {
          return {
            where: async () => rows,
          }
        },
      }
    },
  }
}

function makeUpdateTrx<T>(rows: T[]) {
  return {
    update() {
      return {
        set() {
          return {
            where() {
              return {
                returning: async () => rows,
              }
            },
          }
        },
      }
    },
  }
}

function makeAgent(externalId = "ext-1"): SelectAgent {
  return {
    id: 3,
    workspaceId: 7,
    userId: 10,
    externalId,
    name: "Resolver",
    description: null,
    prompt: null,
    model: "gpt-4o-mini",
    isPublic: true,
    appIntegrations: [],
    allowWebSearch: true,
    isRagOn: true,
    docIds: [],
    createdAt: new Date("2025-02-01T00:00:00.000Z"),
    updatedAt: new Date("2025-02-02T00:00:00.000Z"),
    deletedAt: null,
    via_apiKey: false,
    creation_source: "direct",
  }
}

async function loadAgentDb() {
  return import(`@/db/agent?agentDbRegression=${Date.now()}-${Math.random()}`)
}

describe("getAgentByExternalIdWithPermissionCheck stable behavior", () => {
  test("returns the agent when the user has permission", async () => {
    permissionMock.mockReset()
    permissionMock.mockImplementation(async () => [
      {
        id: 5,
        userId: 10,
        agentId: 3,
        role: UserAgentRole.Owner,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ])

    const mod = await loadAgentDb()
    const agent = makeAgent("stable-1")

    const result = await mod.getAgentByExternalIdWithPermissionCheck(
      makeSelectTrx([agent]),
      "stable-1",
      7,
      10,
    )

    expect(result).toEqual(agent)
  })

  test("returns null when the user has no permission", async () => {
    permissionMock.mockReset()
    permissionMock.mockImplementation(async () => null)

    const mod = await loadAgentDb()
    const agent = makeAgent("stable-2")

    const result = await mod.getAgentByExternalIdWithPermissionCheck(
      makeSelectTrx([agent]),
      "stable-2",
      7,
      10,
    )

    expect(result).toBeNull()
  })
})

describe("agent DB helpers (unchanged by the permission-check fix)", () => {
  test("getAgentByExternalId returns the parsed agent when a row matches", async () => {
    const mod = await loadAgentDb()
    const agent = makeAgent("main-agent")

    const result = await mod.getAgentByExternalId(makeSelectTrx([agent]), "main-agent", 7)

    expect(result).toEqual(agent)
  })

  test("getAgentByExternalId returns null when no row matches", async () => {
    const mod = await loadAgentDb()

    const result = await mod.getAgentByExternalId(makeSelectTrx([]), "missing-agent", 7)

    expect(result).toBeNull()
  })

  test("deleteAgentByExternalId performs a soft delete and returns the deleted row", async () => {
    const mod = await loadAgentDb()
    const agent = makeAgent("to-delete")

    const result = await mod.deleteAgentByExternalId(makeUpdateTrx([agent]), "to-delete", 7)

    expect(result).toEqual(agent)
  })

  test("updateAgentByExternalId returns null when the row to update does not exist", async () => {
    const mod = await loadAgentDb()

    const result = await mod.updateAgentByExternalId(
      makeUpdateTrx([]),
      "nonexistent",
      7,
      { name: "Renamed" },
    )

    expect(result).toBeNull()
  })
})
