import { describe, expect, mock, test } from "bun:test"
import config from "@/config"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

// Mock DB / queue / search / auth modules so importing the upload handler does
// not attempt to open real database or queue connections.
mock.module("@/api/agent", () => ({
  getAuth: mock(() => ({
    email: "user@example.com",
    workspaceExternalId: "ws-1",
    via_apiKey: false,
  })),
  safeGet: mock(() => undefined),
}))
mock.module("@/db/client", () => ({ db: {} }))
mock.module("@/db/user", () => ({
  getUserByEmail: mock(async () => [
    { id: 1, email: "user@example.com", workspaceExternalId: "ws-1" },
  ]),
}))
mock.module("@/db/knowledgeBase", () => ({
  createCollection: mock(async () => null),
  getCollectionById: mock(async () => ({
    id: "cl-1",
    ownerId: 1,
    name: "Docs",
    vespaDocId: "cl-1",
  })),
  getCollectionsByOwner: mock(async () => []),
  getAccessibleCollections: mock(async () => []),
  updateCollection: mock(async () => null),
  softDeleteCollection: mock(async () => null),
  createFolder: mock(async () => null),
  createFileItem: mock(async () => null),
  getCollectionItemById: mock(async () => null),
  getCollectionItemsByParent: mock(async () => []),
  getCollectionItemByPath: mock(async () => null),
  updateCollectionItem: mock(async () => null),
  softDeleteCollectionItem: mock(async () => null),
  getCollectionFileByItemId: mock(async () => null),
  generateStorageKey: mock(() => "storage-key"),
  generateFileVespaDocId: mock(() => "clf-1"),
  generateFolderVespaDocId: mock(() => "clfd-1"),
  generateCollectionVespaDocId: mock(() => "cl-1"),
  getCollectionFilesVespaIds: mock(async () => []),
  getCollectionItemsStatusByCollections: mock(async () => []),
  markParentAsProcessing: mock(async () => undefined),
}))
mock.module("@/db/agent", () => ({
  cleanUpAgentDb: mock(async () => undefined),
  getAgentByExternalId: mock(async () => null),
}))
mock.module("@/queue/api-server-queue", () => ({
  boss: { send: mock(async () => {}) },
  FileProcessingQueue: "file-processing",
  PdfFileProcessingQueue: "file-processing-pdf",
}))
mock.module("@/search/vespa", () => ({
  DeleteDocument: mock(async () => {}),
  GetDocument: mock(async () => []),
}))
mock.module("@/search/utils", () => ({ expandSheetIds: mock(() => []) }))
mock.module("@/integrations/dataSource", () => ({
  checkFileSize: mock(() => {}),
}))
mock.module("@/integrations/dataSource/config", () => ({
  DATASOURCE_CONFIG: {},
  getBaseMimeType: mock(() => ""),
}))
mock.module("@/shared/fileUtils", () => ({ getFileType: mock(() => "pdf") }))
mock.module("jszip", () => ({
  default: { loadAsync: mock(async () => ({ files: {} })) },
}))

const { UploadFilesApi } = await import("@/api/knowledgeBase")

function makeContext(zipSizeBytes: number) {
  const zipFile = new File([new Uint8Array(zipSizeBytes)], "bundle.zip", {
    type: "application/zip",
  })
  const formData = new FormData()
  formData.append("files", zipFile)
  return {
    req: {
      path: "/api/v1/collections/cl-1/upload",
      param: () => "cl-1",
      formData: async () => formData,
    },
    get: (key: string) =>
      key === config.JwtPayloadKey
        ? { sub: "user@example.com", workspaceId: "ws-1" }
        : undefined,
    json: (body: unknown, status?: number) => ({ body, status }),
  }
}

describe("zip upload size validation", () => {
  test("rejects a zip far above the raised cap as too large", async () => {
    const c = makeContext(60 * 1024 * 1024)
    await expect(UploadFilesApi(c as any)).rejects.toThrow(/Zip file too large/)
  })

  test("rejects an oversized 50MB zip with a message naming the maximum size", async () => {
    const c = makeContext(50 * 1024 * 1024)
    await expect(UploadFilesApi(c as any)).rejects.toThrow(/Maximum size is/)
  })

  test("accepts a tiny zip without size-based rejection", async () => {
    const c = makeContext(1024)
    const result = await UploadFilesApi(c as any)
    expect(result).toBeDefined()
    expect((result as any).body.summary).toBeDefined()
  })
})
