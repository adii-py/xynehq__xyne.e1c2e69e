import { beforeEach, describe, expect, mock, test } from "bun:test"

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

// Folder rows keyed by the cleaned (prefix-stripped) DB item id, mirroring the
// collection_items rows returned by getCollectionFoldersItemIds.
// Integrated folder vespa ids use the "clfd-" prefix; after stripping it, the
// remaining portion is the DB item id used to look up the folder row.
const folderRows: Record<string, { id: string; vespaDocId: string | null }> = {
  projects: { id: "projects", vespaDocId: "clfd-projects" },
  "folder-sub": { id: "folder-sub", vespaDocId: "clfd-sub" },
  beta: { id: "beta", vespaDocId: "clfd-beta" },
}

const mockGetCollectionFoldersItemIds = mock(
  async (folderIds: string[]) =>
    folderIds
      .map((id) => folderRows[id])
      .filter((r): r is { id: string; vespaDocId: string | null } => !!r),
)

// Traversal under a given collection/folder vespa doc id producing the files and
// nested folders that RAG is scoped to for a path-based source.
const mockGetAllCollectionAndFolderItems = mock(
  async (vespaDocIds: string[]) => {
    if (vespaDocIds.includes("clfd-projects")) {
      return {
        fileIds: ["file-spec", "file-readme"],
        folderIds: ["folder-sub"],
      }
    }
    if (vespaDocIds.includes("clfd-beta")) {
      return { fileIds: ["file-beta"], folderIds: [] }
    }
    return { fileIds: [], folderIds: [] }
  },
)

const mockGetCollectionFilesVespaIds = mock(
  async (fileIds: string[]) =>
    fileIds.map((fileId) => ({
      vespaDocId:
        {
          "file-spec": "clf-spec",
          "file-readme": "clf-readme",
          "file-beta": "clf-beta",
        }[fileId] ?? null,
    })),
)

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  getLoggerWithChild: () => () => mockLogger,
  Subsystem: { Vespa: "Vespa", Chat: "Chat", Api: "Api" },
}))

mock.module("@/db/client", () => ({
  db: {},
}))

mock.module("@/db/connector", () => ({
  db: {},
  insertConnector: mock(async () => null),
  getConnectors: mock(async () => []),
  getConnectorByApp: mock(async () => null),
  getConnector: mock(async () => null),
  getOAuthConnectorWithCredentials: mock(async () => null),
  getMicrosoftAuthConnectorWithCredentials: mock(async () => null),
  getConnectorByExternalId: mock(async () => null),
  getConnectorById: mock(async () => null),
  getConnectorByAppAndEmailId: mock(async () => null),
  getConnectorByAppAndUserId: mock(async () => null),
  updateConnector: mock(async () => null),
  deleteConnector: mock(async () => null),
  deleteOauthConnector: mock(async () => null),
  loadConnectorState: mock(async () => null),
  saveConnectorState: mock(async () => undefined),
  getDatabaseConnectorForUser: mock(async () => null),
  getOrCreateDatabaseConnectorKbCollectionId: mock(async () => null),
  getDatabaseConnectorExternalIdByKbCollectionId: mock(async () => null),
  clearDatabaseConnectorKbCollectionId: mock(async () => undefined),
}))

mock.module("@/db/user", () => ({
  getPublicUserAndWorkspaceByEmail: mock(async () => []),
  getUserAndWorkspaceByEmail: mock(async () => []),
  getUserAndWorkspaceByOnlyEmail: mock(async () => []),
  getUserByEmail: mock(async () => []),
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

mock.module("@/db/knowledgeBase", () => ({
  getAllFolderItems: mock(async () => []),
  getAllFolderIds: mock(async () => []),
  getCollectionFilesVespaIds: mockGetCollectionFilesVespaIds,
  getAllCollectionAndFolderItems: mockGetAllCollectionAndFolderItems,
  getCollectionFoldersItemIds: mockGetCollectionFoldersItemIds,
  getRecordBypath: mock(async () => null),
}))

mock.module("@/search/vespa", () => ({
  getFolderItems: mock(async () => []),
  GetDocument: mock(async () => ({ root: { children: [] } })),
  searchVespa: mock(async () => ({ root: { children: [] } })),
  searchCollectionRAG: mock(async () => ({ root: { children: [] } })),
}))

const { validateVespaIdInAgentIntegrations, getVespaIdsFromPrefixedItemIds } = await import("@/search/utils")

/**
 * Builds a minimal "agent" shape that only exposes the appIntegrations field the
 * authorization check reads. No other agent fields are needed for this check.
 */
function agentWith(appIntegrations: unknown) {
  return { appIntegrations }
}

describe("agent path-source authorization against agent integrations", () => {
  beforeEach(() => {
    mockGetCollectionFoldersItemIds.mockClear()
    mockGetAllCollectionAndFolderItems.mockClear()
    mockGetCollectionFilesVespaIds.mockClear()
  })

  test("denies access when the agent is missing or has no integrations", async () => {
    await expect(
      validateVespaIdInAgentIntegrations(null, "clf-spec"),
    ).resolves.toBe(false)
    await expect(
      validateVespaIdInAgentIntegrations(agentWith(null), "clf-spec"),
    ).resolves.toBe(false)
    await expect(
      validateVespaIdInAgentIntegrations(agentWith(undefined), "clf-spec"),
    ).resolves.toBe(false)
    await expect(
      validateVespaIdInAgentIntegrations(agentWith([]), "clf-spec"),
    ).resolves.toBe(false)
  })

  test("authorizes a file that lives under an integrated folder configured via knowledge_base itemIds", async () => {
    const agent = agentWith({
      knowledge_base: {
        itemIds: ["clfd-projects"],
        selectedAll: false,
      },
    })

    await expect(
      validateVespaIdInAgentIntegrations(agent as any, "clf-spec"),
    ).resolves.toBe(true)
    await expect(
      validateVespaIdInAgentIntegrations(agent as any, "clf-readme"),
    ).resolves.toBe(true)
    expect(mockGetCollectionFoldersItemIds).toHaveBeenCalled()
    expect(mockGetAllCollectionAndFolderItems).toHaveBeenCalled()
  })

  test("authorizes a nested subfolder under an integrated folder", async () => {
    const agent = agentWith({
      knowledge_base: {
        itemIds: ["clfd-projects"],
        selectedAll: false,
      },
    })

    await expect(
      validateVespaIdInAgentIntegrations(agent as any, "clfd-sub"),
    ).resolves.toBe(true)
  })

  test("denies a file vespa id that falls outside the integrated sources", async () => {
    const agent = agentWith({
      knowledge_base: {
        itemIds: ["clfd-projects"],
        selectedAll: false,
      },
    })

    await expect(
      validateVespaIdInAgentIntegrations(agent as any, "clf-beta"),
    ).resolves.toBe(false)
  })

  test("handles the legacy array form of appIntegrations", async () => {
    const agent = agentWith(["clfd-projects"])

    await expect(
      validateVespaIdInAgentIntegrations(agent as any, "clf-spec"),
    ).resolves.toBe(true)
    await expect(
      validateVespaIdInAgentIntegrations(agent as any, "clf-beta"),
    ).resolves.toBe(false)
  })

  test("authorizes a file under a separately integrated folder", async () => {
    const agent = agentWith({
      knowledge_base: {
        itemIds: ["clfd-beta"],
        selectedAll: false,
      },
    })

    await expect(
      validateVespaIdInAgentIntegrations(agent as any, "clf-beta"),
    ).resolves.toBe(true)
    await expect(
      validateVespaIdInAgentIntegrations(agent as any, "clf-spec"),
    ).resolves.toBe(false)
  })
})

describe("path-based RAG source scope expansion", () => {
  beforeEach(() => {
    mockGetCollectionFoldersItemIds.mockClear()
    mockGetAllCollectionAndFolderItems.mockClear()
    mockGetCollectionFilesVespaIds.mockClear()
  })

  test("expands a prefixed folder source to its descendant files and nested folders", async () => {
    const vespaIds = await getVespaIdsFromPrefixedItemIds(["clfd-projects"])

    expect(vespaIds).toEqual(
      expect.arrayContaining(["clf-spec", "clf-readme", "clfd-sub"]),
    )
    expect(vespaIds).toHaveLength(3)
  })

  test("returns an empty scope for an empty or unresolved prefixed source list", async () => {
    expect(await getVespaIdsFromPrefixedItemIds([])).toEqual([])
    expect(await getVespaIdsFromPrefixedItemIds(["clzf-unknown"])).toEqual([])
  })
})
