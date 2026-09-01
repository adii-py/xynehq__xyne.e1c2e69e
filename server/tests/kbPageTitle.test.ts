import { describe, expect, test, mock, beforeEach } from "bun:test"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

// Capture the vespa document that gets persisted so we can assert on it.
const capturedDocs: any[] = []
const stub = mock(async () => undefined)
mock.module("@/search/vespa", () => ({
  insert: mock(async (doc: any) => {
    capturedDocs.push(doc)
  }),
  insertWithRetry: stub,
  GetDocument: stub,
  getDocumentOrNull: stub,
  UpdateDocument: stub,
  DeleteDocument: stub,
  searchCollectionRAG: stub,
  searchVespa: stub,
  searchVespaAgent: stub,
  searchVespaInFiles: stub,
  groupVespaSearch: stub,
  autocomplete: stub,
  deduplicateAutocomplete: stub,
  searchUsersByNamesAndEmails: stub,
  updateUserQueryHistory: stub,
  ifMailDocumentsExist: stub,
  IfMailDocExist: stub,
  SearchEmailThreads: stub,
  searchGoogleApps: stub,
  getItems: stub,
  getFolderItems: stub,
  getThreadItems: stub,
  SearchVespaThreads: stub,
  insertDataSource: stub,
  insertDataSourceFile: stub,
  getDataSourceByNameAndCreator: stub,
  fetchAllDataSourceFilesByName: stub,
  getDataSourcesByCreator: stub,
  checkIfDataSourceFileExistsByNameAndId: stub,
  getSlackUserDetails: stub,
  getTimestamp: stub,
  GetRandomDocument: stub,
  HybridDefaultProfile: stub,
  GetDocumentsByDocIds: stub,
  searchSlackInVespa: stub,
  getAllDocumentsForAgent: stub,
  ifDocumentsExist: stub,
  insertDocument: stub,
  insertUser: stub,
  UpdateEventCancelledInstances: stub,
  UpdateDocumentPermissions: stub,
  ifDocumentsExistInSchema: stub,
  ifDocumentsExistInChatContainer: stub,
  default: stub,
}))

mock.module("@/services/fileProcessor", () => ({
  FileProcessorService: {
    processFile: mock(async () => [
      {
        chunks: ["chunk one"],
        chunks_pos: [0],
        image_chunks: [],
        image_chunks_pos: [],
        chunks_map: [],
        image_chunks_map: [],
      },
    ]),
  },
}))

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

mock.module("@/db/knowledgeBase", () => ({
  touchCollectionLsStructure: mock(async () => undefined),
  touchCollectionLsStructures: mock(async () => undefined),
  getCollectionById: mock(async () => null),
  getCollectionItemById: mock(async () => null),
  getCollectionLsProjection: mock(async () => null),
  getCollectionsByOwner: mock(async () => []),
  getAccessibleCollections: mock(async () => []),
  recordCollectionLsProjectionError: mock(async () => undefined),
  createCollection: mock(async () => null),
  updateCollection: mock(async () => null),
  softDeleteCollection: mock(async () => null),
  createCollectionItem: mock(async () => null),
  getCollectionItemsByParent: mock(async () => []),
  getCollectionItemByPath: mock(async () => null),
  updateCollectionItem: mock(async () => null),
  softDeleteCollectionItem: mock(async () => null),
  updateCollectionTotalCount: mock(async () => undefined),
  updateFolderTotalCount: mock(async () => undefined),
  updateParentFolderCounts: mock(async () => undefined),
  createFolder: mock(async () => null),
  createFileItem: mock(async () => null),
  getAllCollectionItems: mock(async () => []),
  getParentItems: mock(async () => []),
  getAllFolderIds: mock(async () => []),
  getCollectionFilesVespaIds: mock(async () => []),
  getCollectionItemsStatusByCollections: mock(async () => []),
  getAllCollectionAndFolderItems: mock(async () => ({
    fileIds: [],
    folderIds: [],
  })),
  getAllFolderItems: mock(async () => []),
  getCollectionFoldersItemIds: mock(async () => []),
  getCollectionFileByItemId: mock(async () => null),
  createCollectionFile: mock(async () => null),
  updateCollectionFile: mock(async () => null),
  softDeleteCollectionFile: mock(async () => null),
  generateStorageKey: mock(() => "storage-key"),
  generateFileVespaDocId: mock(() => "file-vespa-id"),
  generateFolderVespaDocId: mock(() => "folder-vespa-id"),
  generateCollectionVespaDocId: mock(() => "collection-vespa-id"),
  markParentAsProcessing: mock(async () => undefined),
  updateParentStatus: mock(async () => undefined),
  upsertCollectionLsProjection: mock(async () => null),
  getRecordBypath: mock(async () => null),
}))

let fileRows: any[] = []
mock.module("@/db/client", () => ({
  db: {
    select: () => ({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            limit: () => Promise.resolve(fileRows),
          }),
        }),
      }),
    }),
    update: () => ({
      set: () => ({
        where: () => Promise.resolve(undefined),
      }),
    }),
  },
}))

const { processJob } = await import("@/queue/fileProcessor")
const { searchToCitation } = await import("@/api/chat/utils")

const makeFileRow = (overrides: any = {}) => ({
  id: "file-1",
  type: "file",
  storagePath: "/tmp/some-file.md",
  vespaDocId: "clf-xyz",
  uploadStatus: "processing",
  fileName: "doc.md",
  path: "/",
  parentId: null,
  mimeType: "text/markdown",
  fileSize: 100,
  originalName: "doc.md",
  collectionId: "cl-1",
  uploadedByEmail: "owner@example.com",
  uploadedById: 1,
  retryCount: 0,
  collectionName: "Docs",
  metadata: {},
  ...overrides,
})

let tmpDir = ""
beforeEach(() => {
  capturedDocs.length = 0
  tmpDir = mkdtempSync(join(tmpdir(), "kbtitle-"))
})

describe("markdown page_title extraction", () => {
  test("extracts page_title from quoted markdown frontmatter into vespa document", async () => {
    const mdPath = join(tmpDir, "doc.md")
    writeFileSync(
      mdPath,
      `---\npage_title: "My Custom Page"\n---\n# Heading\n\nSome body content\n`,
    )
    fileRows = [makeFileRow({ storagePath: mdPath })]

    await processJob({ data: { fileId: "file-1" } })

    expect(capturedDocs).toHaveLength(1)
    expect(capturedDocs[0].pageTitle).toBe("My Custom Page")
  })

  test("extracts page_title without surrounding quotes", async () => {
    const mdPath = join(tmpDir, "doc.md")
    writeFileSync(mdPath, `---\npage_title: Untitled Note\n---\nbody\n`)
    fileRows = [makeFileRow({ storagePath: mdPath })]

    await processJob({ data: { fileId: "file-1" } })

    expect(capturedDocs).toHaveLength(1)
    expect(capturedDocs[0].pageTitle).toBe("Untitled Note")
  })

  test("leaves pageTitle empty when markdown has no page_title frontmatter", async () => {
    const mdPath = join(tmpDir, "doc.md")
    writeFileSync(mdPath, `# Just a heading\n\nNo frontmatter here\n`)
    fileRows = [makeFileRow({ storagePath: mdPath })]

    await processJob({ data: { fileId: "file-1" } })

    expect(capturedDocs).toHaveLength(1)
    expect(capturedDocs[0].pageTitle).toBe("")
  })

  test("exposes page_title in knowledge base citations", () => {
    const citation = searchToCitation({
      fields: {
        sddocname: "kb_items",
        docId: "clf-1",
        clId: "cl-1",
        fileName: "guide.md",
        pageTitle: "Install Guide",
        entity: "file",
        itemId: "item-1",
      },
    } as any)

    expect(citation.page_title).toBe("Install Guide")
  })
})
