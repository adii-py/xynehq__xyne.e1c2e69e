import { describe, expect, test, mock, beforeEach } from "bun:test"

// The Google Drive sync must query Vespa with the correct argument order:
// GetDocument(schema, docId). The sync previously swapped these, so Vespa was
// queried for the wrong (schema, docId) pair whenever a drive change was synced.
// These tests drive the public sync entry point with all I/O (db, google,
// vespa) mocked and assert the order in which sync calls GetDocument.

process.env.ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || "test-encryption-key"
process.env.NODE_ENV = "test"

const FILE_SCHEMA = "file"

const driveJob = {
  id: "sj1",
  connectorId: "c1",
  workspaceId: "w1",
  workspaceExternalId: "we1",
  email: "user@example.com",
  config: {
    type: "googleDriveChangeToken",
    lastSyncedAt: new Date(),
    driveToken: "tok1",
    contactsToken: "ctok",
    otherContactsToken: "otok",
  },
}
const connector = {
  userId: "u1",
  oauthCredentials: { accessToken: "at" },
  credentials: "{}",
}

let getDocumentSpy: ReturnType<typeof mock>
let changesData: any

mock.module("@/db/client", () => ({
  db: { transaction: async (fn: any) => fn({}) },
}))
mock.module("@/db/syncJob", () => ({
  getAppSyncJobs: mock(async (_db: any, app: any) =>
    app === "google-drive" ? [driveJob] : [],
  ),
  updateSyncJob: mock(async () => {}),
}))
mock.module("@/db/connector", () => ({
  getOAuthConnectorWithCredentials: mock(async () => connector),
  getConnector: mock(async () => connector),
}))
mock.module("@/db/user", () => ({
  getUserById: mock(async () => ({ id: "u1", email: "user@example.com" })),
}))
mock.module("@/db/syncHistory", () => ({ insertSyncHistory: mock(async () => {}) }))
mock.module("@/search/vespa", () => ({
  GetDocument: (...args: any) => (getDocumentSpy as any)(...args),
  DeleteDocument: mock(async () => {}),
  UpdateDocument: mock(async () => {}),
  UpdateDocumentPermissions: mock(async () => {}),
  UpdateEventCancelledInstances: mock(async () => {}),
  insert: mock(async () => {}),
  insertDocument: mock(async () => {}),
  deleteAllDocuments: mock(async () => {}),
}))
mock.module("@/integrations/google/utils", () => ({
  DriveMime: { Sheets: "application/vnd.google-apps.spreadsheet" },
  MimeMapForContent: {},
  createJwtClient: mock(),
  driveFileToIndexed: async () => ({}),
  getFile: async () => ({ name: "doc.txt" }),
  getFileContent: async () => ({}),
  getPDFContent: async () => ({}),
  getSheetsFromSpreadSheet: async () => ({}),
  toPermissionsList: (p: any) => p,
}))
mock.module("@/integrations/google/gmail", () => ({ parseMail: () => ({}) }))
mock.module("@/integrations/google", () => ({
  eventFields: {},
  getAttachments: async () => [],
  getAttendeesOfEvent: async () => [],
  getEventStartTime: async () => new Date(),
  getJoiningLink: async () => "",
  getPresentationToBeIngested: async () => null,
  getSpreadsheet: async () => ({ data: {} }),
  getTextFromEventDescription: async () => "",
  getUniqueEmails: async () => [],
  insertContact: async () => {},
}))
class FakeOAuth2 {
  setCredentials() {}
}
mock.module("googleapis", () => ({
  google: {
    auth: { OAuth2: FakeOAuth2 },
    drive: () => ({ changes: { list: async () => changesData } }),
    people: () => ({
      people: { connections: { list: async () => ({ data: {} }) } },
      otherContacts: { list: async () => ({ data: {} }) },
    }),
    gmail: () => ({}),
    sheets: () => ({}),
    calendar: () => ({}),
  },
}))

const { handleGoogleOAuthChanges } = await import("@/integrations/google/sync")

describe("sync GetDocument argument order (Google Drive)", () => {
  beforeEach(() => {
    getDocumentSpy = mock(async () => ({
      fields: { mimeType: "text/plain", permissions: [] },
    }))
  })

  const runSync = async () => {
    await handleGoogleOAuthChanges(null as any, { data: {} } as any)
  }

  test("deleting a file queries Vespa for GetDocument(schema, docId)", async () => {
    changesData = {
      data: {
        changes: [{ fileId: "doc123", removed: true }],
        newStartPageToken: "newTok",
      },
    }
    await runSync()
    expect(getDocumentSpy).toHaveBeenCalledWith(FILE_SCHEMA, "doc123")
  })

  test("deleting a file falls back to spreadsheet with GetDocument(schema, docId_0)", async () => {
    getDocumentSpy.mockImplementation(async () => {
      const err = new Error("not found")
      ;(err as any).cause = new Error(
        "Failed to fetch document: 404 Not Found - missing",
      )
      throw err
    })
    getDocumentSpy.mockImplementationOnce(async () => {
      const err = new Error("not found")
      ;(err as any).cause = new Error(
        "Failed to fetch document: 404 Not Found - missing",
      )
      throw err
    })
    // second call resolves with a document
    getDocumentSpy.mockImplementationOnce(async () => ({
      fields: { mimeType: "text/plain", permissions: [] },
    }))
    changesData = {
      data: {
        changes: [{ fileId: "doc123", removed: true }],
        newStartPageToken: "newTok",
      },
    }
    await runSync()
    const calls = getDocumentSpy.mock.calls
    expect(calls).toHaveLength(2)
    // the fallback lookup must use the spreadsheet id as the docId (schema first)
    expect(calls[1][0]).toBe(FILE_SCHEMA)
    expect(calls[1][1]).toBe("doc123_0")
  })

  test("adding a file queries Vespa for GetDocument(schema, docId)", async () => {
    changesData = {
      data: {
        changes: [{ fileId: "doc456", file: { name: "doc.txt" } }],
        newStartPageToken: "newTok",
      },
    }
    await runSync()
    expect(getDocumentSpy).toHaveBeenCalledWith(FILE_SCHEMA, "doc456")
  })
})
