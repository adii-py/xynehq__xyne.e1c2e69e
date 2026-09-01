import { HybridDefaultProfile, SearchModes } from "@/search/vespa"
import { expect, test, describe } from "bun:test"

// HybridDefaultProfile returns the public YQL query string used to select
// documents from Vespa. The time-range fix ensures that a selected time range
// constrains BOTH the chunk-embedding and the text-embedding retrieval branches
// (previously only the chunk-embedding branch carried the time bounds).

function textEmbeddingBranch(yql: string): string {
  const start = yql.indexOf("nearestNeighbor(text_embeddings, e)")
  return yql.slice(start)
}

describe("HybridDefaultProfile time range selection", () => {
  test("full time range constrains the text-embedding retrieval branch", () => {
    const { yql } = HybridDefaultProfile(
      5,
      null,
      null,
      SearchModes.NativeRank,
      { from: 1000, to: 2000 },
    )
    const branch = textEmbeddingBranch(yql)
    expect(branch).toContain("updatedAt >= 1000 and updatedAt <= 2000")
  })

  test("open-ended time range constrains the text-embedding retrieval branch", () => {
    const { yql } = HybridDefaultProfile(
      5,
      null,
      null,
      SearchModes.NativeRank,
      { from: 1000, to: null },
    )
    const branch = textEmbeddingBranch(yql)
    expect(branch).toContain("updatedAt >= 1000")
    expect(branch).not.toContain("updatedAt <= 1000")
  })
})
