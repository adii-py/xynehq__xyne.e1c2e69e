import { describe, expect, test } from "bun:test"
import type { CollectionItem } from "../db/schema"
import { getCollectionItemsByParent } from "../db/knowledgeBase"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const createItem = (
  overrides: Partial<CollectionItem> &
    Required<Pick<CollectionItem, "name" | "type" | "position">>,
): CollectionItem => ({
  id: `item-${Math.random()}`,
  collectionId: "collection-alpha",
  parentId: null,
  workspaceId: 1,
  ownerId: 1,
  name: overrides.name,
  type: overrides.type,
  path: "/",
  position: overrides.position,
  vespaDocId: "clf-item",
  totalFileCount: 0,
  originalName: overrides.name,
  storagePath: "/tmp/x.md",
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

// Captures the ORDER BY clauses produced by getCollectionItemsByParent and
// applies the same directions to the provided items, exposing the observable
// ordering result through the public API.
function orderByMock(items: CollectionItem[]) {
  const orderBy = (
    ...clauses: Array<{ queryChunks: Array<{ name?: string; value?: unknown }> }>
  ): CollectionItem[] => {
    const sorted = [...items]
    for (const clause of [...clauses].reverse()) {
      const last = clause.queryChunks[clause.queryChunks.length - 1]
      const raw = last?.value
      const dir = (Array.isArray(raw) ? raw.join("") : String(raw ?? "")).trim()
      const column = clause.queryChunks[1]?.name
      const mult = dir === "desc" ? -1 : 1
      sorted.sort((a, b) => {
        const av = (a as any)[column!]
        const bv = (b as any)[column!]
        if (av < bv) return -1 * mult
        if (av > bv) return 1 * mult
        return 0
      })
    }
    return sorted
  }
  const where = () => ({ orderBy })
  const from = () => ({ where })
  const select = () => ({ from })
  return { trx: { select } }
}

describe("getCollectionItemsByParent ordering", () => {
  test("returns folders before files, ordered by position asc then name asc", async () => {
    const items = [
      createItem({ name: "zzz", type: "folder", position: 1 }),
      createItem({ name: "aaa", type: "folder", position: 2 }),
      createItem({ name: "mmm", type: "file", position: 1 }),
      createItem({ name: "nnn", type: "file", position: 0 }),
    ]

    const { trx } = orderByMock(items)
    const result = await getCollectionItemsByParent(trx as any, "collection-alpha", null)

    // folders (type "folder") come before files (type "file"); within each
    // group, position asc then name asc.
    expect(result.map((i) => i.name)).toEqual([
      "zzz", // folder, position 1
      "aaa", // folder, position 2
      "nnn", // file, position 0
      "mmm", // file, position 1
    ])
  })

  test("orders entries of the same type by position asc then name asc", async () => {
    const items = [
      createItem({ name: "b", type: "folder", position: 1 }),
      createItem({ name: "c", type: "folder", position: 0 }),
      createItem({ name: "a", type: "folder", position: 2 }),
    ]

    const { trx } = orderByMock(items)
    const result = await getCollectionItemsByParent(trx as any, "collection-alpha", null)

    // position asc, then name asc within equal positions
    expect(result.map((i) => i.name)).toEqual(["c", "b", "a"])
  })

  test("applies the same ordering to nested children under a specific parent", async () => {
    const items = [
      createItem({ name: "inner-b", type: "file", position: 0, parentId: "folder-1" }),
      createItem({ name: "inner-a", type: "file", position: 3, parentId: "folder-1" }),
      createItem({ name: "folder-child", type: "folder", position: 0, parentId: "folder-1" }),
    ]

    const { trx } = orderByMock(items)
    const result = await getCollectionItemsByParent(
      trx as any,
      "collection-alpha",
      "folder-1",
    )

    // folders before files; among files position asc
    expect(result.map((i) => i.name)).toEqual([
      "folder-child", // folder
      "inner-b", // file, position 0
      "inner-a", // file, position 3
    ])
  })
})
