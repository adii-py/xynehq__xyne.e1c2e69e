import { extractImageFileNames } from "@/api/chat/utils"
import { describe, expect, test } from "bun:test"

type Doc = { fields: { docId: string } }

describe("rag-off image context extraction", () => {
  test("captures image file names when the matching document is the first result", () => {
    const context =
      "Image File Names:\n0_photo.png\nTitle: Quarterly report\nvespa relevance score: 0.7"
    const results: Doc[] = [
      { fields: { docId: "0" } },
      { fields: { docId: "1" } },
    ]

    const { imageFileNames } = extractImageFileNames(context, results as any)

    // The referenced doc is at index 0; it must not be treated as missing.
    expect(imageFileNames).toEqual(["0_0_photo.png"])
  })

  test("keeps the full image content when it contains 'vespa relevance score' without a colon", () => {
    const context = [
      "Image File Names:",
      "0_some vespa relevance score note.png",
      "Title: Deck",
    ].join("\n")
    const results: Doc[] = [
      { fields: { docId: "x" } },
      { fields: { docId: "0" } },
    ]

    const { imageFileNames } = extractImageFileNames(context, results as any)

    // Content after "vespa relevance score" must still be captured.
    expect(imageFileNames).toEqual([
      "1_0_some",
      "1_vespa",
      "1_relevance",
      "1_score",
      "1_note.png",
    ])
  })
})
