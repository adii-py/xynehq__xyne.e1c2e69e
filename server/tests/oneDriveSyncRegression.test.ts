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
  id: "doc-9",
  name: "notes.docx",
  webUrl: "https://onedrive.example/notes",
  createdDateTime: "2024-02-01T00:00:00Z",
  lastModifiedDateTime: "2024-02-02T00:00:00Z",
  size: 2048,
  file: { mimeType: undefined },
  createdBy: { user: { displayName: "Bob", email: "bob@example.com" } },
  parentReference: { id: "folder-2", name: "Docs", path: "/drive/root:/Docs" },
}

describe("OneDrive sync stable behavior", () => {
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
    getFilePermissions.mockImplementation(() =>
      Promise.resolve(["bob@example.com"]),
    )
  })

  test("deleting a spreadsheet change routes through the spreadsheet deleter", async () => {
    const spreadsheetDoc = {
      fields: {
        mimeType: "application/vnd.ms-excel",
        permissions: ["bob@example.com", "carol@example.com"],
      },
    }
    getDocumentOrSpreadsheet.mockImplementation(() =>
      Promise.resolve(spreadsheetDoc),
    )

    const stats = await sync.handleOneDriveChange(
      { ...baseChange, id: "sheet-1", deleted: { state: "deleted" } },
      {},
      "bob@example.com",
    )

    expect(deleteWholeSpreadsheet).toHaveBeenCalled()
    // A spreadsheet is not removed through the generic document path
    expect(deleteDocument).not.toHaveBeenCalled()
  })

  test("adding a brand-new file reports it as added and inserts it", async () => {
    const stats = await sync.handleOneDriveChange(
      { ...baseChange, id: "new-file-1" },
      {},
      "bob@example.com",
    )

    expect(stats.added).toBe(1)
    expect(stats.updated).toBe(0)
    expect(insertWithRetry).toHaveBeenCalled()
    const vespaData = insertWithRetry.mock.calls[0][0]
    expect(vespaData.docId).toBe("new-file-1")
    expect(vespaData.title).toBe("notes.docx")
  })

  test("deleted change for an unknown document does not delete anything", async () => {
    getDocumentOrSpreadsheet.mockImplementation(() => Promise.resolve(null))

    const stats = await sync.handleOneDriveChange(
      { ...baseChange, id: "ghost-1", deleted: { state: "deleted" } },
      {},
      "bob@example.com",
    )

    expect(deleteDocument).not.toHaveBeenCalled()
    expect(deleteWholeSpreadsheet).not.toHaveBeenCalled()
    expect(stats.removed).toBe(0)
  })
})
