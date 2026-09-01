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

const mockGetAllFolderIds = mock(async (folderIds: string[]) => {
  if (folderIds.includes("folder-projects")) {
    return ["folder-api", "folder-docs"]
  }
  return []
})

const mockGetCollectionFilesVespaIds = mock(async (fileIds: string[]) =>
  fileIds.map((fileId) => ({
    vespaDocId:
      {
        "file-spec": "clf-spec",
        "file-readme": "clf-readme",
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
  getAllFolderIds: mockGetAllFolderIds,
  getCollectionFilesVespaIds: mockGetCollectionFilesVespaIds,
  getAllCollectionAndFolderItems: mock(async () => ({ fileIds: [], folderIds: [] })),
  getCollectionFoldersItemIds: mock(async () => []),
  getRecordBypath: mock(async () => null),
}))

mock.module("@/search/vespa", () => ({
  getFolderItems: mock(async () => []),
  GetDocument: mock(async () => ({ root: { children: [] } })),
  searchVespa: mock(async () => ({ root: { children: [] } })),
  searchCollectionRAG: mock(async () => ({ root: { children: [] } })),
}))

const { extractCollectionVespaIds } = await import("@/search/utils")

describe("collection source target translation to Vespa ids", () => {
  beforeEach(() => {
    mockGetAllFolderIds.mockClear()
    mockGetCollectionFilesVespaIds.mockClear()
  })

  test("folder targets are kept and expanded with their descendant folders", async () => {
    const result = await extractCollectionVespaIds({
      collectionSelections: [
        {
          collectionIds: [],
          collectionFolderIds: ["folder-projects"],
          collectionFileIds: [],
        },
      ],
    } as any)

    expect(result.collectionFolderIds).toEqual([
      "folder-projects",
      "folder-api",
      "folder-docs",
    ])
    expect(mockGetAllFolderIds).toHaveBeenCalledWith(["folder-projects"], {})
  })

  test("file targets are translated to their vespa document ids, skipping missing ones", async () => {
    const result = await extractCollectionVespaIds({
      collectionSelections: [
        {
          collectionIds: [],
          collectionFolderIds: [],
          collectionFileIds: ["file-spec", "file-readme", "file-missing"],
        },
      ],
    } as any)

    expect(result.collectionFileIds).toEqual(["clf-spec", "clf-readme"])
    expect(mockGetCollectionFilesVespaIds).toHaveBeenCalledWith(
      ["file-spec", "file-readme", "file-missing"],
      {},
    )
  })

  test("collection ids are preserved as-is", async () => {
    const result = await extractCollectionVespaIds({
      collectionSelections: [
        {
          collectionIds: ["collection-alpha", "collection-beta"],
          collectionFolderIds: [],
          collectionFileIds: [],
        },
      ],
    } as any)

    expect(result.collectionIds).toEqual(["collection-alpha", "collection-beta"])
  })
})
