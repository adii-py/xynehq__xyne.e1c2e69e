import { extractImageFileNames } from "@/api/chat/utils"
import { describe, expect, test } from "bun:test"

type Doc = { fields: { docId: string } }

describe("rag-off image context regression", () => {
  test("maps image file names with the result index for a non-zero matching doc", () => {
    const context = [
      "Image File Names:",
      "5_a.png",
      "5_b.png",
      "Title: Slides",
      "vespa relevance score: 0.9",
    ].join("\n")
    const results: Doc[] = [
      { fields: { docId: "1" } },
      { fields: { docId: "2" } },
      { fields: { docId: "5" } },
    ]

    const { imageFileNames } = extractImageFileNames(context, results as any)

    expect(imageFileNames).toEqual(["2_5_a.png", "2_5_b.png"])
  })

  test("returns an empty list when no matching doc is present in the results", () => {
    const context =
      "Image File Names:\ndoc_9_chart.png\nTitle: Notes\nvespa relevance score: 0.4"
    const results: Doc[] = [{ fields: { docId: "doc_1" } }]

    const { imageFileNames } = extractImageFileNames(context, results as any)

    expect(imageFileNames).toEqual([])
  })

  test("returns an empty list when the context has no image file names section", () => {
    const context = "Title: Meeting\nSummary: reviewed goals"
    const results: Doc[] = [{ fields: { docId: "doc_1" } }]

    const { imageFileNames } = extractImageFileNames(context, results as any)

    expect(imageFileNames).toEqual([])
  })
})
