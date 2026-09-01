import { describe, expect, test } from "bun:test"
import { updateCollection } from "../db/knowledgeBase"
import { createSharedResultBlocks } from "../integrations/slack/formatters"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const DRIZZLE_TABLE_NAME = Symbol.for("drizzle:Name")

function getTableName(table: unknown): string | undefined {
  if (!table || typeof table !== "object") {
    return undefined
  }
  return (table as Record<symbol, string | undefined>)[DRIZZLE_TABLE_NAME]
}

const baseCollection = {
  id: "collection-1",
  workspaceId: 1,
  ownerId: 1,
  name: "My Collection",
  description: null,
  vespaDocId: "cl-collection-1",
  isPrivate: true,
  totalItems: 0,
  lastUpdatedByEmail: null,
  lastUpdatedById: null,
  uploadStatus: "pending",
  statusMessage: null,
  retryCount: 0,
  metadata: {},
  permissions: [],
  collectionSourceUpdatedAt: new Date("2025-01-01T00:00:00.000Z"),
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2025-01-01T00:00:00.000Z"),
  deletedAt: null,
  via_apiKey: false,
}

function createUpdateCollectionTrx(overrides: Record<string, unknown> = {}) {
  const updateCalls: Array<{
    tableName?: string
    values?: Record<string, unknown>
  }> = []

  const trx = {
    update(table: unknown) {
      const call: { tableName?: string; values?: Record<string, unknown> } = {
        tableName: getTableName(table),
      }
      updateCalls.push(call)

      return {
        set(values: Record<string, unknown>) {
          call.values = values
          return {
            where() {
              return {
                returning: async () => [
                  {
                    ...baseCollection,
                    ...overrides,
                  },
                ],
              }
            },
          }
        },
      }
    },
  }

  return { trx: trx as any, updateCalls }
}

describe("updateCollection", () => {
  test("applies the provided updates and returns the updated collection", async () => {
    const { trx, updateCalls } = createUpdateCollectionTrx({
      name: "Renamed",
      description: "New description",
    })

    const result = await updateCollection(trx, "collection-1", {
      name: "Renamed",
      description: "New description",
    })

    expect(result).toBeDefined()
    expect(result.name).toBe("Renamed")
    expect(updateCalls).toHaveLength(1)
    expect(updateCalls[0]?.tableName).toBe("collections")
    // The update must carry through the requested fields plus a refreshed updatedAt.
    expect(updateCalls[0]?.values).toMatchObject({
      name: "Renamed",
      description: "New description",
    })
    expect(updateCalls[0]?.values).toHaveProperty("updatedAt")
  })

  test("preserves the collection when optional metadata is omitted", async () => {
    const { trx, updateCalls } = createUpdateCollectionTrx(baseCollection)

    // Saving with no optional values (empty update set) must still resolve to a collection.
    const result = await updateCollection(trx, "collection-1", {})

    expect(result).toBeDefined()
    expect(result.id).toBe("collection-1")
    expect(updateCalls).toHaveLength(1)
    expect(updateCalls[0]?.values).toHaveProperty("updatedAt")
  })
})

describe("createSharedResultBlocks", () => {
  test("returns well-formed blocks even when no metadata is present", () => {
    const blocks = createSharedResultBlocks(
      "U123",
      "https://example.com/doc",
      "Quarterly Report",
      "A short snippet",
      "",
      "budget 2025",
    )

    expect(Array.isArray(blocks)).toBe(true)
    expect(blocks.length).toBeGreaterThan(0)

    const texts = blocks
      .filter((b) => b.type === "section")
      .map((b: any) => b.text?.text ?? "")
    expect(texts.join("\n")).toContain("Quarterly Report")
    expect(texts.join("\n")).toContain("<@U123>")
  })

  test("links to the original document when a url is provided and metadata is absent", () => {
    const blocks = createSharedResultBlocks(
      "U456",
      "https://example.com/report.pdf",
      "Report",
      "snippet",
      "",
      "query",
    )

    const allText = JSON.stringify(blocks)
    expect(allText).toContain("https://example.com/report.pdf")
    expect(allText).toContain("View original document")
  })
})
