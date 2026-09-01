/**
 * Held-out regression tests for the stable mail-ingestion attachment parsing
 * helpers (MIME-to-entity mapping and payload attachment parsing).
 *
 * These behaviors predate and are unrelated to the in-memory buffer
 * refactor and must continue to pass.
 */
import { describe, expect, test } from "bun:test"
import {
  getMailAttachmentEntity,
  parseAttachments,
} from "../integrations/google/worker-utils"
import { MailAttachmentEntity } from "../search/types"

describe("mail ingestion attachment entity mapping", () => {
  test("maps common mime types to their attachment entity", () => {
    expect(getMailAttachmentEntity("application/pdf")).toBe(
      MailAttachmentEntity.PDF,
    )
    expect(
      getMailAttachmentEntity(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ),
    ).toBe(MailAttachmentEntity.WordDocument)
    expect(
      getMailAttachmentEntity(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ),
    ).toBe(MailAttachmentEntity.Sheets)
    expect(getMailAttachmentEntity("text/csv")).toBe(MailAttachmentEntity.CSV)
    expect (
      getMailAttachmentEntity(
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      ),
    ).toBe(MailAttachmentEntity.PowerPointPresentation)
    expect(getMailAttachmentEntity("text/plain")).toBe(
      MailAttachmentEntity.Text,
    )
    expect(getMailAttachmentEntity("text/markdown")).toBe(
      MailAttachmentEntity.Text,
    )
  })

  test("tolerates mime parameters and maps unknown types to NotValid", () => {
    expect(getMailAttachmentEntity("application/pdf; charset=utf-8")).toBe(
      MailAttachmentEntity.PDF,
    )
    expect(getMailAttachmentEntity("application/octet-stream")).toBe(
      MailAttachmentEntity.NotValid,
    )
    expect(getMailAttachmentEntity("")).toBe(MailAttachmentEntity.NotValid)
  })
})

describe("mail ingestion attachment parsing", () => {
  test("extracts attachments and filenames from a message part", () => {
    const payload = {
      parts: [
        {
          filename: "invoice.pdf",
          mimeType: "application/pdf",
          body: { attachmentId: "att-1", size: "2048" },
        },
        {
          filename: "",
          parts: [
            {
              filename: "notes.docx",
              mimeType:
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
              body: { attachmentId: "att-2", size: "5120" },
            },
          ],
        },
      ],
    }
    const { attachments, filenames } = parseAttachments(payload as any)
    expect(filenames).toEqual(["invoice.pdf", "notes.docx"])
    expect(attachments).toHaveLength(2)
    expect(attachments[0]).toMatchObject({
      fileType: "application/pdf",
      fileSize: 2048,
    })
    expect(attachments[1]).toMatchObject({
      fileType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      fileSize: 5120,
    })
  })

  test("returns empty results when there are no attachments", () => {
    const payload = { parts: [{ filename: "", mimeType: "text/plain" }] }
    const { attachments, filenames } = parseAttachments(payload as any)
    expect(filenames).toEqual([])
    expect(attachments).toEqual([])
  })
})
