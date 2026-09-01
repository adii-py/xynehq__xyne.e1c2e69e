import { describe, expect, test, mock, afterEach } from "bun:test"
import {
  HybridDefaultProfile,
  SearchModes,
  searchVespa,
} from "@/search/vespa"
import { Apps, DriveEntity } from "@/search/types"

// Capture the payload that searchVespa sends to the Vespa endpoint so tests
// can assert on the requested rank profile and query parameters without
// requiring a live Vespa instance.
const capturePayload = () => {
  let payload: Record<string, unknown> | null = null
  global.fetch = mock((_url: unknown, opts: any) => {
    payload = JSON.parse(opts.body)
    return Promise.resolve(
      new Response(
        JSON.stringify({ root: { children: [], fields: { totalCount: 0 } } }),
        { status: 200 },
      ),
    )
  })
  return () => payload
}

describe("random rank-profile", () => {
  afterEach(() => {
    mock.restore()
  })

  test("SearchModes.Random maps to the default_random Vespa rank profile", () => {
    expect(SearchModes.Random).toBe("default_random")
  })

  test("HybridDefaultProfile resolves the random rank profile", () => {
    const result = HybridDefaultProfile(10, null, null, SearchModes.Random)
    expect(result.profile).toBe("default_random")
  })

  test("random rank profile is preserved alongside all search filters", () => {
    const timestampRange = { from: 1000, to: 2000 }
    const result = HybridDefaultProfile(
      5,
      Apps.Gmail,
      DriveEntity.Docs,
      SearchModes.Random,
      timestampRange,
      ["id1"],
      ["SPAM"],
    )
    expect(result.profile).toBe("default_random")
    expect(result.yql).toContain("app contains @app")
    expect(result.yql).toContain("entity contains @entity")
    expect(result.yql).toContain("updatedAt >= 1000 and updatedAt <= 2000")
    expect(result.yql).toContain("!(docId contains 'id1')")
    expect(result.yql).toContain("!(labels contains 'SPAM')")
  })

  test("searchVespa sends the random rank profile to Vespa", async () => {
    const getPayload = capturePayload()
    await searchVespa("hello", "a@b.com", null, null, {
      rankProfile: SearchModes.Random,
      limit: 5,
    })
    const payload = getPayload()
    expect(payload).not.toBeNull()
    expect(payload!["ranking.profile"]).toBe("default_random")
  })

  test("searchVespa forwards maxHits to Vespa with a custom value", async () => {
    const getPayload = capturePayload()
    await searchVespa("hello", "a@b.com", null, null, {
      rankProfile: SearchModes.Random,
      maxHits: 42,
      limit: 5,
    })
    const payload = getPayload()
    expect(payload).not.toBeNull()
    expect(payload!["maxHits"]).toBe(42)
  })

  test("searchVespa applies the default maxHits when none is provided", async () => {
    const getPayload = capturePayload()
    await searchVespa("hello", "a@b.com", null, null, {
      rankProfile: SearchModes.Random,
      limit: 5,
    })
    const payload = getPayload()
    expect(payload).not.toBeNull()
    expect(payload!["maxHits"]).toBe(400)
  })
})
