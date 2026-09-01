import { describe, expect, test } from "bun:test"
import { XyneTools } from "@/shared/types"
import { normalizeKnowledgeBaseToolArgs } from "@/api/chat/knowledgeBaseToolArgs"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("normalizeKnowledgeBaseToolArgs search targets", () => {
  test("parses stringified JSON objects inside a targets array into objects", () => {
    const result = normalizeKnowledgeBaseToolArgs(XyneTools.searchKnowledgeBase, {
      query: "alpha docs",
      filters: {
        targets: [
          '{"type":"collection","collectionId":"collection-alpha"}',
          '{"type":"folder","folderId":"folder-projects"}',
        ],
      },
    }) as { filters: { targets: unknown[] } }

    expect(result.filters.targets).toEqual([
      { type: "collection", collectionId: "collection-alpha" },
      { type: "folder", folderId: "folder-projects" },
    ])
  })

  test("keeps a non-array, non-JSON targets value instead of dropping it", () => {
    const result = normalizeKnowledgeBaseToolArgs(XyneTools.searchKnowledgeBase, {
      query: "alpha docs",
      filters: {
        targets: "pending-selection",
      },
    }) as { filters: { targets: unknown } }

    expect(result.filters.targets).toBe("pending-selection")
  })
})
