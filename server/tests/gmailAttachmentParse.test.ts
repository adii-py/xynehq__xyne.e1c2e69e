import { describe, expect, test } from "bun:test"
import { parseAttachments } from "@/integrations/google/worker-utils"

describe("parseAttachments (email attachment extraction)", () => {
  test("extracts filenames and attachment metadata from attachment parts", () => {
    const payload = {
      parts: [
        { mimeType: "text/plain", filename: "", body: { data: "hello" } },
        {
          mimeType: "application/pdf",
          filename: "invoice.pdf",
          body: { attachmentId: "att1", size: "5120" },
        },
      ],
    }

    const { attachments, filenames } = parseAttachments(payload as any)

    expect(filenames).toEqual(["invoice.pdf"])
    expect(attachments).toEqual([
      { fileType: "application/pdf", fileSize: 5120 },
    ])
  })

  test("recurses into nested parts and skips parts without attachment ids", () => {
    const payload = {
      parts: [
        {
          mimeType: "multipart/alternative",
          parts: [
            { mimeType: "text/plain", filename: "", body: { data: "nested" } },
            {
              mimeType: "application/pdf",
              filename: "nested.pdf",
              body: { attachmentId: "att2", size: "1024" },
            },
          ],
        },
        { mimeType: "image/png", filename: "pic.png", body: { data: "no-id" } },
      ],
    }

    const { attachments, filenames } = parseAttachments(payload as any)

    expect(filenames).toEqual(["nested.pdf"])
    expect(attachments).toEqual([
      { fileType: "application/pdf", fileSize: 1024 },
    ])
  })
})
