import { describe, expect, test, mock, afterEach } from "bun:test"
import {
  HybridDefaultProfile,
  SearchModes,
  searchVespa,
} from "@/search/vespa"

// Capture the payload searchVespa sends to the Vespa endpoint so tests can
// assert on existing (unchanged) rank profiles without a live Vespa instance.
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

describe("existing rank profiles are unaffected", () => {
  afterEach(() => {
    mock.restore()
  })

  test("SearchModes exposes the existing NativeRank and BM25 profiles", () => {
    expect(SearchModes.NativeRank).toBe("default_native")
    expect(SearchModes.BM25).toBe("default_bm25")
    expect(SearchModes.AI).toBe("default_ai")
  })

  test("HybridDefaultProfile keeps defaulting to NativeRank", () => {
    const result = HybridDefaultProfile(10, null, null)
    expect(result.profile).toBe("default_native")
  })

  test("HybridDefaultProfile resolves the BM25 rank profile", () => {
    const result = HybridDefaultProfile(10, null, null, SearchModes.BM25)
    expect(result.profile).toBe("default_bm25")
  })

  test("HybridDefaultProfile resolves the AI rank profile", () => {
    const result = HybridDefaultProfile(10, null, null, SearchModes.AI)
    expect(result.profile).toBe("default_ai")
  })

  test("searchVespa sends NativeRank when no rankProfile is given", async () => {
    const getPayload = capturePayload()
    await searchVespa("hi", "a@b.com", null, null, { limit: 5 })
    const payload = getPayload()
    expect(payload).not.toBeNull()
    expect(payload!["ranking.profile"]).toBe("default_native")
  })

  test("searchVespa sends BM25 when explicitly requested", async () => {
    const getPayload = capturePayload()
    await searchVespa("hi", "a@b.com", null, null, {
      rankProfile: SearchModes.BM25,
      limit: 5,
    })
    const payload = getPayload()
    expect(payload).not.toBeNull()
    expect(payload!["ranking.profile"]).toBe("default_bm25")
  })
})
