import {
  describe,
  expect,
  test,
  mock,
  beforeEach,
} from "bun:test"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCrOjzykUZI7cXw
8FpmUaW7Sbf73FoVA/wxGCwEfZ+Rss+e+RZ2dHrMG0KLXo3fwq/LM32RFJirK7Ll
SZrqMNCk7YqIfL7RcTgZw7F5nroNlCZNBwc0n7h++MqBx8yqRf+SPM2lQwpKanCp
5t0MplV4KnO6XRNRC52CYoDzk/WKRsxxJImg37T9wgiDOEaFtfEGwznXBP1W4bRh
wmIuqbn4EZsUVM/vcNgKq+YD+MHp+mwkN/u1V6PZLALvv9AG+gjA4ahx4wQk8GGS
Er9cpnFbzrC7vrgQfAzYSpdsMeUqHANAlMTUHy8sEmFqnWadt3d3EwuUvUZQGTng
dgdIg6HlAgMBAAECggEAEezZXOLPfaqtWlasfWIBHHUQYToFZjDSHHOgMWIoq9CR
LV58jFm6UewX+yN4F8Y3sBP2X733vjz8ups02rJ8jTTe7VXzMKrjyXKz/XxGlE2q
Ss24Yo5xT+g3ZFRofSTcfKXdOMv8Dk6hTRrBkRBICfnrvpqoKd0HmBLm1q5qeeyu
mq4ZpxSQCC38e0LFimn2JIDLJvJU9bWHv+aoU4FFNKp5a4JhM61iSlajBgFmmDLk
RSQKbq18uk1baCNafm3vtRO+GmOcbXszY6DZUqLdzRR4dCw7Cew9nvQ1KLUkakwP
4ds1U2k2jelY2UnrHRgLUhBHFtmWfuvgvXSzpt1gawKBgQDbQZMgaDk9mx0LFUDy
+2uJ2fSctjoaBUBBr1O3WuNnAV9seYy9umdB72rVvyvtztMZElPEbDEish4EFYie
FHRUn674/Ht7l8bPnl98MJMn9VztZVX97EpJH0HsgUCNfYa6BDVl/QFCUDO472P5
MzFfEkZoqTL8j5bzC64QKW/U4wKBgQDH7CkDyOIAbYh21NkUM0N8S6+psZZSxAu/
sgmqDmcUknJ/YEAv4auTqqU+CmOYYFOhAO1eDvnQHxj5+hvVVnZTUef1eNXhugVD
UH7h8/rxMZLlXKPGDqd64UuHXhrmDST8Mw87xIIxheXBsAZpUUHAxzjKFPBYeMKe
C29MfduwlwKBgGtN+n1fxLPb2Cj2a+T/GzBKFSclH+ZgL4R2FBimSKi+yT7Ddhfc
xHBGhhi6CPvHvxSEHa8B7EI4vevtxgDnrc9En1OH7b8dFtXBgqW6+CoUMTiV4bH2
FJ0YySDAWSFmD6u2J5QUcKtNqSKXNmxdm4oV3ZOXSzbD53Jngvax8ONVAoGBAJoi
UhDP7KZFzGNJgL+ZMlt/AsTC3NGcwi4d9mN8zS5IJixcKcCArUag1ts5KUYOZguI
ankM9L7nats3YAQfsARW7o4LhmKMh4g5ZEmSUBNqlAVvYfjNzYPodNG91OEumygx
uXnr7DCAOf4VVywVcKtPLVJnyFF9cRZmXH3NvvWrAoGAEpznThQO1gffSNBL7/1l
+Wi3qDaCXY8/nZmMje41zPsAgqMylfejW5gdivKFD9g5GA/tsdbJy4vFf4Y3dqVV
LWCVxClETOZ6btrdzgoVEvaglJePnkAZbB6DSdqjiIVcVMF0ZeJVjb+ey/Iub15e
JWExDiOBvbII44Q9bma37cw=
-----END PRIVATE KEY-----`

const SYNCJOB = {
  id: 42,
  connectorId: "conn-1",
  email: "sa@example.com",
  workspaceId: 1,
  workspaceExternalId: "ws-ext",
  config: {
    type: "googleDriveChangeToken",
    driveToken: "driveTok",
    contactsToken: "contactsTok",
    otherContactsToken: "otherTok",
    lastSyncedAt: new Date(),
  },
}

const CONNECTOR = {
  userId: 1,
  credentials: JSON.stringify({
    client_email: "sa@example.com",
    private_key: PRIVATE_KEY,
  }),
}

function errorWithStatus(message: string, status: number) {
  return Object.assign(new Error(message), { response: { status } })
}

mock.module("@/server", () => ({ wsConnections: new Set() }))
mock.module("../integrations/google/utils", () => ({
  createJwtClient: () => ({ getAccessToken: async () => ({ token: "fake" }) }),
  mimeTypeMap: {},
  driveFileToIndexed: async () => ({}),
  DriveMime: { Docs: "", PDF: "", Sheets: "", Slides: "" },
  getFile: async () => null,
  getFileContent: async () => null,
  getPDFContent: async () => null,
  getSheetsFromSpreadSheet: async () => null,
  MimeMapForContent: {},
  toPermissionsList: () => [],
  checkDownloadsFolder: async () => {},
  DocsParsingError: class _ extends Error {},
}))
mock.module("@/db/client", () => ({
  db: { transaction: async (cb: any) => cb({}) },
}))
mock.module("@/db/syncJob", () => ({
  insertSyncJob: async () => ({}),
  getAppSyncJobs: async (trx: any, app: any) =>
    app === "google-drive" ? [SYNCJOB] : [],
  updateSyncJob: async () => ({}),
  getAppSyncJobsByEmail: async () => [],
}))
mock.module("@/db/connector", () => ({
  insertConnector: async () => ({}),
  getConnectors: async () => [],
  getConnector: async () => CONNECTOR,
  getOAuthConnectorWithCredentials: async () => ({}),
  getConnectorByExternalId: async () => ({}),
  updateConnector: async () => ({}),
}))
mock.module("@/db/user", () => ({
  getPublicUserAndWorkspaceByEmail: async () => ({}),
  getUserAndWorkspaceByEmail: async () => ({}),
  getUserAndWorkspaceByOnlyEmail: async () => ({}),
  getUserByEmail: async () => ({}),
  createUser: async () => ({}),
  getUserById: async () => ({ email: "user@example.com" }),
}))
mock.module("@/db/syncHistory", () => ({ insertSyncHistory: async () => ({}) }))

let connectionsListMock: any
let otherContactsListMock: any

const baseJob = {
  id: 1,
  name: "sync",
  data: {},
  state: "active",
  retrycount: 0,
  retrydelay: 0,
  retrybackoff: false,
  startafter: new Date(),
  startedon: new Date(),
  singletonkey: null,
  singletonon: null,
  expirein: null,
  keepuntil: new Date(),
  on_complete: false,
  output: null,
  createdon: new Date(),
  completedon: null,
  deletedon: null,
  timestamps: [],
  _ready: false,
}

async function installGoogleMocks() {
  const { google } = await import("googleapis")
  ;(google as any).drive = mock(() => ({
    changes: {
      list: mock(async () => ({
        data: { changes: [], newStartPageToken: "driveTok" },
      })),
    },
  }))
  ;(google as any).people = mock(() => ({
    people: { connections: { list: connectionsListMock } },
    otherContacts: { list: otherContactsListMock },
  }))
}

describe("sync error propagation regression", () => {
  beforeEach(() => {
    connectionsListMock = mock(async () => ({
      data: { connections: [], nextSyncToken: "tok", nextPageToken: "" },
    }))
    otherContactsListMock = mock(async () => ({
      data: { otherContacts: [], nextSyncToken: "tok", nextPageToken: "" },
    }))
  })

  test("a non-token contacts sync error still fails the workspace sync", async () => {
    connectionsListMock = mock(async () => {
      throw errorWithStatus("some internal failure", 500)
    })
    await installGoogleMocks()

    const sync = await import("@/integrations/google/sync")
    const pgBoss = await import("pg-boss")

    await expect(
      sync.handleGoogleServiceAccountChanges(pgBoss.default, baseJob),
    ).rejects.toThrow()
  })

  test("an unrelated contacts 400 error still fails the workspace sync", async () => {
    connectionsListMock = mock(async () => {
      throw errorWithStatus("some other bad request", 400)
    })
    await installGoogleMocks()

    const sync = await import("@/integrations/google/sync")
    const pgBoss = await import("pg-boss")

    await expect(
      sync.handleGoogleServiceAccountChanges(pgBoss.default, baseJob),
    ).rejects.toThrow()
  })

  test("an unrelated other-contacts 400 error still fails the workspace sync", async () => {
    otherContactsListMock = mock(async () => {
      throw errorWithStatus("another bad request", 400)
    })
    await installGoogleMocks()

    const sync = await import("@/integrations/google/sync")
    const pgBoss = await import("pg-boss")

    await expect(
      sync.handleGoogleServiceAccountChanges(pgBoss.default, baseJob),
    ).rejects.toThrow()
  })
})
