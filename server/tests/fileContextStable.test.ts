import { describe, expect, test } from "bun:test"
import { answerContextMap } from "@/ai/context"
import { fileSchema, KbItemsSchema } from "@xyne/vespa-ts/types"
import type { VespaSearchResults, VespaFileSearch, VespaKbFileSearch } from "@xyne/vespa-ts/types"

const userMetadata = { userTimezone: "America/New_York", dateForAI: "2024-01-01" }

function fileField(over: Partial<VespaFileSearch> = {}): VespaFileSearch {
  return {
    docId: "file-doc",
    app: "drive" as any,
    entity: "file" as any,
    fileName: "notes.txt",
    storagePath: "/tmp/notes.txt",
    chunks: ["c1", "c2"],
    image_chunks: [],
    chunks_pos: [0, 1],
    image_chunks_pos: [],
    chunks_map: [],
    image_chunks_map: [],
    metadata: "{}",
    uploadedBy: "uploader@example.com",
    title: "Meeting Notes",
    mimeType: "text/plain",
    fileSize: 42,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    sddocname: fileSchema,
    matchfeatures: {},
    rankfeatures: {},
    relevance: 1,
    source: "",
    documentid: "id:file:file-doc",
    structMap: undefined as any,
    description: "",
    linkName: undefined as any,
    chunks_summary: ["noteA", "noteB"],
    chunks_pos_summary: [0, 1],
    ...over,
  }
}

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
    chunks_summary: ["chunkA", "chunkB"],
    image_chunks_summary: undefined,
    chunks_pos_summary: [0, 1],
    image_chunks_pos_summary: undefined,
    ...over,
  }
}

describe("adjacent file/search context behavior", () => {
  test("regular file context keeps title and chunk content", () => {
    const res = answerContextMap(
      { fields: fileField(), relevance: 1 } as any as VespaSearchResults,
      userMetadata,
    )

    expect(res).toContain("Title: Meeting Notes")
    expect(res).toContain("Content: noteA")
    expect(res).toContain("noteB")
    expect(res).toContain("Mime Type: text/plain")
  })

  test("collection file context without an image summary keeps content and omits the image line", () => {
    const res = answerContextMap(
      { fields: kbField(), relevance: 1 } as any as VespaSearchResults,
      userMetadata,
    )

    expect(res).toContain("File: report.pdf")
    expect(res).toContain("Knowledge Base ID: cl-1")
    expect(res).toContain("Content: chunkA")
    expect(res).toContain("chunkB")
    expect(res).not.toContain("Image File Names:")
  })
})
