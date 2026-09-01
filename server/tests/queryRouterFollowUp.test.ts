import { QueryRouterResponseSchema, QueryType } from "@/ai/types"
import { describe, expect, test } from "bun:test"

describe("query router follow-up classification contract", () => {
  test("SearchWithoutFilters follow-up preserves filterQuery and temporal direction", () => {
    const parsed = QueryRouterResponseSchema.parse({
      type: QueryType.SearchWithoutFilters,
      isFollowUp: true,
      filters: { count: 5 },
      filterQuery: "marketing project",
      direction: "next",
    })
    expect(parsed.type).toBe(QueryType.SearchWithoutFilters)
    expect(parsed.isFollowUp).toBe(true)
    expect(parsed.filterQuery).toBe("marketing project")
    expect(parsed.direction).toBe("next")
  })

  test("GetItems follow-up preserves filterQuery and temporal direction", () => {
    const parsed = QueryRouterResponseSchema.parse({
      type: QueryType.GetItems,
      isFollowUp: true,
      filters: { count: 3 },
      filterQuery: "quarterly report",
      direction: "prev",
    })
    expect(parsed.type).toBe(QueryType.GetItems)
    expect(parsed.isFollowUp).toBe(true)
    expect(parsed.filterQuery).toBe("quarterly report")
    expect(parsed.direction).toBe("prev")
  })

  test("SearchWithFilters follow-up preserves filterQuery and a null temporal direction", () => {
    const parsed = QueryRouterResponseSchema.parse({
      type: QueryType.SearchWithFilters,
      isFollowUp: true,
      filters: { app: "gmail", count: 10 },
      filterQuery: "invoice",
      direction: null,
    })
    expect(parsed.type).toBe(QueryType.SearchWithFilters)
    expect(parsed.isFollowUp).toBe(true)
    expect(parsed.filterQuery).toBe("invoice")
    expect(parsed.direction).toBeNull()
  })

  test("edge: nullable filterQuery and direction are accepted without transformation", () => {
    const parsed = QueryRouterResponseSchema.parse({
      type: QueryType.GetItems,
      isFollowUp: false,
      filters: { count: 5 },
      filterQuery: null,
      direction: null,
    })
    expect(parsed.isFollowUp).toBe(false)
    expect(parsed.filterQuery).toBeNull()
    expect(parsed.direction).toBeNull()
  })
})
