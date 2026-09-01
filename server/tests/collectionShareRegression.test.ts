import { describe, expect, test } from "bun:test"
import { createCollection, getCollectionById } from "../db/knowledgeBase"
import {
  createSearchIntroBlocks,
  createShareConfirmationBlocks,
} from "../integrations/slack/formatters"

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

function makeCollection(overrides: Record<string, unknown> = {}) {
  return {
    id: "collection-new",
    workspaceId: 2,
    ownerId: 3,
    name: "Docs",
    description: "some docs",
    vespaDocId: "cl-generated-id",
    isPrivate: true,
    totalItems: 0,
    lastUpdatedByEmail: null,
    lastUpdatedById: null,
    uploadStatus: "pending",
    statusMessage: null,
    retryCount: 0,
    metadata: {},
    permissions: [],
    collectionSourceUpdatedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    via_apiKey: false,
    ...overrides,
  }
}

describe("createCollection", () => {
  test("creates a collection and returns it with a generated vespaDocId", async () => {
    const insertCalls: string[] = []

    const trx = {
      insert(table: unknown) {
        insertCalls.push(getTableName(table) ?? "")
        return {
          values: () => ({
            returning: async () => [makeCollection()],
          }),
        }
      },
    }

    const created = await createCollection(trx as any, {
      workspaceId: 2,
      ownerId: 3,
      name: "Docs",
      description: "some docs",
    })

    expect(created.id).toBe("collection-new")
    expect(created.name).toBe("Docs")
    expect(created.vespaDocId).toBe("cl-generated-id")
    expect(insertCalls).toEqual(["collections"])
  })

  test("still resolves a collection by id", async () => {
    const trx = {
      select: () => ({
        from: () => ({
          where: async () => [makeCollection({ name: "Existing" })],
        }),
      }),
    }

    const found = await getCollectionById(trx as any, "collection-existing")
    expect(found).not.toBeNull()
    expect(found?.name).toBe("Existing")
  })
})

describe("slack stable formatters", () => {
  test("keeps the search-introduction message structure stable", () => {
    const blocks = createSearchIntroBlocks("U999", 3)
    expect(blocks).toHaveLength(1)
    expect(blocks[0]?.type).toBe("section")
    const text = (blocks[0] as any).text?.text ?? ""
    expect(text).toContain("<@U999>")
    expect(text).toContain("3 results")
  })

  test("keeps the share confirmation blocks well-formed", () => {
    const blocks = createShareConfirmationBlocks()
    expect(blocks).toHaveLength(2)
    expect(blocks[0]?.type).toBe("section")
    expect(JSON.stringify(blocks)).toContain("✅ Result shared")
  })
})
