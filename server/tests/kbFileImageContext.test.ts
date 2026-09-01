import { describe, expect, test } from "bun:test"
import { answerContextMap } from "@/ai/context"
import { KbItemsSchema } from "@xyne/vespa-ts/types"
import type { VespaSearchResults, VespaKbFileSearch } from "@xyne/vespa-ts/types"

const userMetadata = { userTimezone: "America/New_York", dateForAI: "2024-01-01" }

function kbField(over: Partial<VespaKbFileSearch> = {}): VespaKbFileSearch {
  return {
    docId: "doc-1",
    clId: "cl-1",
    itemId: "item-1",
    app: "kb" as any,
    entity: "file" as any,
    fileName: "report.pdf",
    description: "",
    storagePath: "/tmp/report.pdf",
    chunks: ["c1"],
    image_chunks: [],
    chunks_pos: [0],
    image_chunks_pos: [0],
    chunks_map: [],
    image_chunks_map: [],
    metadata: "",
    createdBy: "user@example.com",
    duration: 0,
    mimeType: "application/pdf",
    fileSize: 1024,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    sddocname: KbItemsSchema,
    matchfeatures: undefined as any,
    relevance: 1,
    source: "",
    documentid: "id:kb_items:doc-1",
    chunks_summary: ["chunkA"],
    image_chunks_summary: undefined,
    chunks_pos_summary: [0],
    image_chunks_pos_summary: undefined,
    ...over,
  }
}

describe("knowledge base file context includes image chunk summary", () => {
  test("surfaces an Image File Names line when an image chunks summary is present", () => {
    const res = answerContextMap(
      {
        fields: kbField({
          image_chunks_summary: ["report-fig-1.png"],
          image_chunks_pos_summary: [5],
        }),
        relevance: 1,
      } as any as VespaSearchResults,
      userMetadata,
    )

    expect(res).toContain("Image File Names:")
  })

  test("names image refs using the doc id and image chunk position", () => {
    const res = answerContextMap(
      {
        fields: kbField({
          image_chunks_summary: ["report-fig-1.png"],
          image_chunks_pos_summary: [5],
        }),
        relevance: 1,
      } as any as VespaSearchResults,
      userMetadata,
    )

    expect(res).toContain("Image File Names: doc-1_5")
  })
})
