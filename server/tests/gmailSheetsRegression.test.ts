import { describe, expect, test } from "bun:test"
import {
  getGmailAttachmentChunks,
  getMailAttachmentEntity,
  parseAttachments,
} from "@/integrations/google/worker-utils"
import { MailAttachmentEntity } from "@/search/types"

function mockGmailWithData(b64: string) {
  return {
    users: {
      messages: {
        attachments: {
          get: async () => ({ data: { data: b64 } }),
        },
      },
    },
  } as any
}

describe("getMailAttachmentEntity", () => {
  test("classifies spreadsheet and csv mime types", () => {
    expect(
      getMailAttachmentEntity(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ),
    ).toBe(MailAttachmentEntity.Sheets)
    expect(getMailAttachmentEntity("application/vnd.ms-excel")).toBe(
      MailAttachmentEntity.Sheets,
    )
    expect(getMailAttachmentEntity("text/csv")).toBe(MailAttachmentEntity.CSV)
  })

  test("classifies pdf, word, pptx and text mime types", () => {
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
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      ),
    ).toBe(MailAttachmentEntity.PowerPointPresentation)
    expect(getMailAttachmentEntity("text/plain")).toBe(
      MailAttachmentEntity.Text,
    )
    expect(getMailAttachmentEntity("application/octet-stream")).toBe(
      MailAttachmentEntity.NotValid,
    )
  })
})

describe("getGmailAttachmentChunks", () => {
  test("returns text chunks for a text/plain attachment", async () => {
    const content =
      "Quarterly report\nSales rose significantly this quarter across all regions."
    const res = await getGmailAttachmentChunks(
      mockGmailWithData(Buffer.from(content).toString("base64")),
      {
        messageId: "m1",
        attachmentId: "a1",
        filename: "note.txt",
        size: { value: content.length },
        mimeType: "text/plain",
      },
      {} as any,
    )
    expect(res).not.toBeNull()
    expect(res!.join(" ")).toContain("Quarterly report")
    expect(res!.join(" ")).toContain("regions")
  })

  test("returns chunks for a text/html attachment", async () => {
    const content = "<html><body><p>Meeting notes from Monday</p></body></html>"
    const res = await getGmailAttachmentChunks(
      mockGmailWithData(Buffer.from(content).toString("base64")),
      {
        messageId: "m1",
        attachmentId: "a1",
        filename: "page.html",
        size: { value: content.length },
        mimeType: "text/html",
      },
      {} as any,
    )
    expect(res).not.toBeNull()
    expect(res!.join(" ")).toContain("Meeting notes")
  })
})

describe("parseAttachments", () => {
  test("collects nested attachment parts and filenames", () => {
    const payload = {
      parts: [
        {
          filename: "doc.pdf",
          mimeType: "application/pdf",
          body: { attachmentId: "x1", size: "100" },
        },
        {
          parts: [
            {
              filename: "img.png",
              mimeType: "image/png",
              body: { attachmentId: "x2", size: "50" },
            },
          ],
        },
      ],
    } as any

    const res = parseAttachments(payload)
    expect(res.filenames).toEqual(["doc.pdf", "img.png"])
    expect(res.attachments).toHaveLength(2)
    expect(res.attachments[0].fileType).toBe("application/pdf")
    expect(res.attachments[0].fileSize).toBe(100)
    expect(res.attachments[1].fileType).toBe("image/png")
  })

  test("returns empty lists when there are no parts", () => {
    const res = parseAttachments({} as any)
    expect(res.filenames).toEqual([])
    expect(res.attachments).toEqual([])
  })
})
