import { describe, expect, test } from "bun:test"
import { getMailAttachmentEntity as googleEntity } from "@/integrations/google/worker-utils"
import { getMailAttachmentEntity as msEntity } from "@/integrations/microsoft/attachment-utils"
import { MailAttachmentEntity } from "@xyne/vespa-ts/types"

describe("mail attachment entity: stable mappings", () => {
  test("supported document types map to their entities (google)", () => {
    expect(googleEntity("application/pdf")).toBe(MailAttachmentEntity.PDF)
    expect(googleEntity("text/csv")).toBe(MailAttachmentEntity.CSV)
    expect(googleEntity("application/msword")).toBe(MailAttachmentEntity.WordDocument)
    expect(googleEntity("application/vnd.ms-powerpoint")).toBe(
      MailAttachmentEntity.PowerPointPresentation,
    )
  })

  test("text MIME types with parameters are trimmed correctly (google)", () => {
    expect(googleEntity("text/plain; charset=UTF-8")).toBe(MailAttachmentEntity.Text)
    expect(googleEntity(" TEXT/HTML ")).toBe(MailAttachmentEntity.Text)
    expect(googleEntity("Text/Markdown; charset=utf-8")).toBe(MailAttachmentEntity.Text)
  })

  test("microsoft sibling is stable and maps default to NotValid", () => {
    expect(msEntity("application/pdf")).toBe(MailAttachmentEntity.PDF)
    expect(msEntity("text/plain; charset=utf-8")).toBe(MailAttachmentEntity.Text)
    expect(msEntity("application/zip")).toBe(MailAttachmentEntity.NotValid)
  })
})
