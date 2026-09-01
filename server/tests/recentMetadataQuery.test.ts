import { Apps } from "@/search/types"
import { getSortedScoredChunks } from "@/search/mappers"
import { HybridDefaultProfile, SearchModes } from "@/search/vespa"
import { QueryType } from "@/ai/types"
import { expect, test, describe } from "bun:test"

describe("recency-based metadata query support", () => {
  test("one-sided timestamp range with no bounds is accepted instead of throwing", () => {
    // Previously this input raised an error; recency queries must be allowed
    // to run without an explicit from/to bound.
    const result = HybridDefaultProfile(
      5,
      null,
      null,
      SearchModes.NativeRank,
      { from: null, to: null },
    )
    expect(result).toBeDefined()
    expect(result.yql).toContain("permissions contains @email")
  })

  test("a distinct recency rank profile is exposed and usable", () => {
    // A rank profile dedicated to recency/globally-sorted ordering must be
    // available, distinct from the standard one, and pass through the query
    // builder.
    expect(SearchModes.GlobalSorted).toBeDefined()
    expect(SearchModes.GlobalSorted).not.toBe(SearchModes.NativeRank)

    const result = HybridDefaultProfile(
      5,
      Apps.GoogleDrive,
      null,
      SearchModes.GlobalSorted,
      { from: 1000, to: null },
    )
    expect(result.profile).toBe(SearchModes.GlobalSorted)
  })

  test("unspecific metadata query type is spelled RetrieveUnspecificMetadata", () => {
    expect(QueryType.RetrieveUnspecificMetadata).toBe(
      "RetrieveUnspecificMetadata",
    )
    expect(QueryType.RetrieveMetadata).toBe("RetrieveMetadata")
  })

  test("chunks fall back to zero-score mapping when matchfeatures lack chunk scores", () => {
    // Edge path: when the search response carries no per-chunk score cells,
    // the chunk summaries should still map through with default scores instead
    // of crashing.
    const mapped = getSortedScoredChunks({}, ["chunk A", "chunk B"])
    expect(mapped.map((c) => c.chunk)).toEqual(["chunk A", "chunk B"])
    expect(mapped.every((c) => c.score === 0)).toBe(true)
  })
})
