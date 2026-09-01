import {
  describe,
  expect,
  test,
  mock,
  beforeEach,
  beforeAll,
} from "bun:test"

// --- Mock graph / Vespa / DB boundaries so handleOneDriveChange runs fully in-memory ---
const mk = () => mock(() => Promise.resolve())

const deleteDocument = mock(() => Promise.resolve())
const getDocumentOrNull = mock(() => Promise.resolve(null))
const insertWithRetry = mock(() => Promise.resolve())
const updateDocumentPermissions = mock(() => Promise.resolve())
const getFilePermissions = mock(() => Promise.resolve([]))
const getDocumentOrSpreadsheet = mock(() => Promise.resolve(null))
const deleteWholeSpreadsheet = mock(() => Promise.resolve())

mock.module("../search/vespa", () => ({
  insert: mk(), GetDocument: mk(), getDocumentOrNull, UpdateDocument: mk(),
  DeleteDocument: deleteDocument, searchCollectionRAG: mk(), searchVespa: mk(),
  searchVespaAgent: mk(), searchVespaInFiles: mk(), groupVespaSearch: mk(),
  autocomplete: mk(), deduplicateAutocomplete: mk(), searchUsersByNamesAndEmails: mk(),
  updateUserQueryHistory: mk(), ifMailDocumentsExist: mk(), IfMailDocExist: mk(),
  SearchEmailThreads: mk(), searchGoogleApps: mk(), getItems: mk(), getFolderItems: mk(),
  searchSlackMessages: mk(), SearchVespaThreads: mk(), insertDataSource: mk(),
  insertDataSourceFile: mk(), getDataSourceByNameAndCreator: mk(),
  fetchAllDataSourceFilesByName: mk(), getDataSourcesByCreator: mk(),
  checkIfDataSourceFileExistsByNameAndId: mk(), fetchSlackEntity: mk(),
  getTimestamp: mk(), GetRandomDocument: mk(), HybridDefaultProfile: mk(),
  GetDocumentsByDocIds: mk(), searchSlackInVespa: mk(), getAllDocumentsForAgent: mk(),
  ifDocumentsExist: mk(), insertDocument: mk(), insertUser: mk(),
  UpdateEventCancelledInstances: mk(), insertWithRetry,
  UpdateDocumentPermissions: updateDocumentPermissions,
  ifDocumentsExistInSchema: mk(), ifDocumentsExistInChatContainer: mk(), default: {},
}))

mock.module("../integrations/google/sync", () => ({
  deleteWholeSpreadsheet,
  getDocumentOrSpreadsheet,
}))

mock.module("../integrations/microsoft/utils", () => ({
  CustomServiceAuthProvider: class {},
  getFilePermissions,
  getFilePermissionsSharepoint: mock(() => Promise.resolve([])),
  processFileContent: mk(),
  loggerWithChild: () => ({
    error: mock(), info: mock(), warn: mock(), debug: mock(),
  }),
  MicrosoftMimeType: {
    ExcelSpreadsheetModern: "application/vnd.ms-excel",
  },
  microsoftMimeTypeMap: {},
  getEntityFromMimeType: () => "Misc",
}))

let sync: any
beforeAll(async () => {
  sync = await import("../integrations/microsoft/sync")
})

const baseChange = {
  id: "doc-1",
  name: "report.docx",
  webUrl: "https://onedrive.example/report",
  createdDateTime: "2024-01-01T00:00:00Z",
  lastModifiedDateTime: "2024-01-05T00:00:00Z",
  size: 4096,
  file: { mimeType: undefined },
  createdBy: { user: { displayName: "Alice", email: "alice@example.com" } },
  parentReference: { id: "folder-1", name: "Parent", path: "/drive/root:/Parent" },
}

describe("OneDrive personal file permission sync", () => {
  beforeEach(() => {
    deleteDocument.mockClear()
    getDocumentOrNull.mockClear()
    insertWithRetry.mockClear()
    updateDocumentPermissions.mockClear()
    getFilePermissions.mockClear()
    getDocumentOrSpreadsheet.mockClear()
    deleteWholeSpreadsheet.mockClear()
    getDocumentOrNull.mockImplementation(() => Promise.resolve(null))
    getDocumentOrSpreadsheet.mockImplementation(() => Promise.resolve(null))
    getFilePermissions.mockImplementation(() => Promise.resolve([]))
  })

  test("adding a file stores the full shared-user permission list", async () => {
    getFilePermissions.mockImplementation(() =>
      Promise.resolve(["alice@example.com", "bob@example.com"]),
    )

    const stats = await sync.handleOneDriveChange(
      baseChange,
      {},
      "alice@example.com",
    )

    expect(insertWithRetry).toHaveBeenCalled()
    const vespaData = insertWithRetry.mock.calls[0][0]
    // Permissions must reflect the actual collaborators, not just the owner
    expect(vespaData.permissions).toEqual([
      "alice@example.com",
      "bob@example.com",
    ])
    expect(stats.added).toBe(1)
  })

  test("updating a file reflects newly shared users in stored permissions", async () => {
    // Existing doc already had the owner as its only grant
    getDocumentOrNull.mockImplementation(() =>
      Promise.resolve({
        fields: { permissions: ["alice@example.com"] },
      }),
    )
    getFilePermissions.mockImplementation(() =>
      Promise.resolve(["alice@example.com", "carol@example.com"]),
    )

    const stats = await sync.handleOneDriveChange(
      baseChange,
      {},
      "alice@example.com",
    )

    expect(stats.updated).toBe(1)
    expect(insertWithRetry).toHaveBeenCalled()
    const vespaData = insertWithRetry.mock.calls[0][0]
    expect(vespaData.permissions).toEqual([
      "alice@example.com",
      "carol@example.com",
    ])
  })

  test("deleting a shared file removes the whole document instead of stripping one user", async () => {
    getDocumentOrSpreadsheet.mockImplementation(() =>
      Promise.resolve({
        fields: {
          mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          permissions: ["alice@example.com", "bob@example.com"],
        },
      }),
    )

    const stats = await sync.handleOneDriveChange(
      { ...baseChange, deleted: { state: "deleted" } },
      {},
      "alice@example.com",
    )

    expect(deleteDocument).toHaveBeenCalled()
    expect(updateDocumentPermissions).not.toHaveBeenCalled()
    expect(stats.removed).toBe(1)
  })

  test("skips indexing when no users hold permission on the file", async () => {
    getFilePermissions.mockImplementation(() => Promise.resolve([]))

    const stats = await sync.handleOneDriveChange(
      baseChange,
      {},
      "alice@example.com",
    )

    expect(insertWithRetry).not.toHaveBeenCalled()
    expect(stats.updated).toBe(0)
    expect(stats.added).toBe(1)
  })
})
