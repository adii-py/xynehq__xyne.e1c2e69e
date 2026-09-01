import { answerMetadataContextMap } from "@/ai/context"
import { describe, expect, test } from "bun:test"

const baseFields = {
  sddocname: "mail_attachment",
  app: "gmail",
  entity: "pdf",
  docId: "doc-1",
  mailId: "mail-1",
  threadId: "thread-1",
  timestamp: 1710000000000,
  permissions: ["user@xyne.com"],
  filename: "quarterly-report.pdf",
  fileType: "application/pdf",
  partId: 3,
  chunks: ["Quarterly figures."],
  source: "vespa",
  documentid: "id:mail_attachment:doc-1",
  chunks_summary: ["Quarterly figures."],
}

const asSearchResult = (fields: Record<string, unknown>, relevance = 0.88) =>
  ({ fields: { ...baseFields, ...fields }, relevance, pathId: undefined }) as never

describe("answerMetadataContextMap for mail attachments", () => {
  test("returns a context describing the attachment metadata", () => {
    const ctx = answerMetadataContextMap(asSearchResult({}))

    expect(ctx).toContain("App: gmail")
    expect(ctx).toContain("Entity: pdf")
    expect(ctx).toContain("Filename: quarterly-report.pdf")
    expect(ctx).toContain("FileType: application/pdf")
    expect(ctx).toContain("Attachment_no: 3")
  })

  test("omits optional metadata fields that are absent without throwing", () => {
    const ctx = answerMetadataContextMap(
      asSearchResult({ filename: "notes.txt", fileType: undefined, partId: undefined }),
    )

    expect(ctx).toContain("App: gmail")
    expect(ctx).toContain("Entity: pdf")
    expect(ctx).toContain("Filename: notes.txt")
    expect(ctx).not.toContain("FileType:")
    expect(ctx).not.toContain("Attachment_no:")
  })
})
