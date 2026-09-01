import { describe, expect, test } from "bun:test"
import { XyneTools } from "@/shared/types"
import { normalizeKnowledgeBaseToolArgs } from "@/api/chat/knowledgeBaseToolArgs"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("normalizeKnowledgeBaseToolArgs stable behavior", () => {
  test("keeps plain string targets inside a targets array untouched", () => {
    const result = normalizeKnowledgeBaseToolArgs(XyneTools.searchKnowledgeBase, {
      query: "alpha docs",
      filters: {
        targets: ["collection-alpha", "folder-projects"],
      },
    }) as { filters: { targets: unknown[] } }

    expect(result.filters.targets).toEqual([
      "collection-alpha",
      "folder-projects",
    ])
  })

  test("parses a stringified target object for the ls tool", () => {
    const result = normalizeKnowledgeBaseToolArgs("ls", {
      target: '{"type":"collection","collectionId":"collection-alpha"}',
    }) as { target: unknown }

    expect(result.target).toEqual({
      type: "collection",
      collectionId: "collection-alpha",
    })
  })

  test("leaves args for unrelated tools completely unchanged", () => {
    const args = {
      query: "alpha docs",
      filters: { targets: ['{"type":"collection","collectionId":"x"}'] },
    }
    const result = normalizeKnowledgeBaseToolArgs(
      XyneTools.searchGlobal,
      args,
    )

    expect(result).toBe(args)
  })

  test("returns non-object args untouched", () => {
    const plain = "just-a-string"
    const result = normalizeKnowledgeBaseToolArgs(
      XyneTools.searchKnowledgeBase,
      plain,
    )

    expect(result).toBe(plain)
  })
})
