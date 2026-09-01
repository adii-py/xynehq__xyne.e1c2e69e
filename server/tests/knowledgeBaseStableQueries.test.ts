import { describe, expect, test } from "bun:test"
import type { CollectionItem } from "../db/schema"
import {
  getCollectionItemById,
  getCollectionItemByPath,
} from "../db/knowledgeBase"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const createItem = (
  overrides: Partial<CollectionItem> = {},
): CollectionItem => ({
  id: "item-1",
  collectionId: "collection-alpha",
  parentId: null,
  workspaceId: 1,
  ownerId: 1,
  name: "README.md",
  type: "file",
  path: "/docs",
  position: 0,
  vespaDocId: "clf-item-1",
  totalFileCount: 0,
  originalName: "README.md",
  storagePath: "/tmp/readme.md",
  storageKey: "storage-key",
  mimeType: "text/markdown",
  fileSize: 128,
  checksum: null,
  uploadedByEmail: "owner@example.com",
  uploadedById: 1,
  lastUpdatedByEmail: "owner@example.com",
  lastUpdatedById: 1,
  processingInfo: {},
  processedAt: null,
  uploadStatus: "completed" as any,
  statusMessage: null,
  retryCount: 0,
  metadata: {},
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2025-01-02T00:00:00.000Z"),
  deletedAt: null,
  ...overrides,
})

// These lookup helpers do not apply ordering; they resolve the rows provided
// (or empty) so the functions can be exercised through the public API.
function selectTrx(rows: CollectionItem[] | null) {
  const where = async () => (rows ? rows : [])
  const from = () => ({ where })
  const select = () => ({ from })
  return { trx: { select } }
}

describe("getCollectionItemById", () => {
  test("returns the item when an active item matches the id", async () => {
    const item = createItem({ id: "abc-123" })
    const { trx } = selectTrx([item])

    const result = await getCollectionItemById(trx as any, "abc-123")

    expect(result).not.toBeNull()
    expect(result!.id).toBe("abc-123")
    expect(result!.name).toBe("README.md")
    expect(result!.type).toBe("file")
  })

  test("returns null when no item matches the id", async () => {
    const { trx } = selectTrx(null)

    const result = await getCollectionItemById(trx as any, "missing-id")

    expect(result).toBeNull()
  })
})

describe("getCollectionItemByPath", () => {
  test("returns the item matching collection, path, and name", async () => {
    const item = createItem({
      collectionId: "collection-beta",
      path: "/reports",
      name: "quarterly.pdf",
    })
    const { trx } = selectTrx([item])

    const result = await getCollectionItemByPath(
      trx as any,
      "collection-beta",
      "/reports",
      "quarterly.pdf",
    )

    expect(result).not.toBeNull()
    expect(result!.collectionId).toBe("collection-beta")
    expect(result!.name).toBe("quarterly.pdf")
    expect(result!.path).toBe("/reports")
  })

  test("returns null when no item matches the path and name", async () => {
    const { trx } = selectTrx(null)

    const result = await getCollectionItemByPath(
      trx as any,
      "collection-beta",
      "/reports",
      "missing.pdf",
    )

    expect(result).toBeNull()
  })
})
