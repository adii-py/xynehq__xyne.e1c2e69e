import { describe, expect, test, mock, afterAll } from "bun:test"

const insertMock = mock(async () => {})

// Mock the DB insert and the Gmail attachment chunk retrieval so we can test
// parseMail's counting logic in isolation (no real Vespa/filesystem).
mock.module("@/search/vespa", () => ({
  insert: insertMock,
}))
mock.module("@/integrations/google/worker-utils", () => ({
  getGmailAttachmentChunks: mock(async (_gmail: any, meta: any) =>
    meta.attachmentId === "att-ok" ? ["chunk one", "chunk two"] : null,
  ),
  parseAttachments: (payload: any) => {
    const filenames: string[] = []
    const attachments: any[] = []
    const traverse = (parts: any[]) => {
      for (const part of parts) {
        if (part.filename && part.body && part.body.attachmentId) {
          filenames.push(part.filename)
          attachments.push({
            fileType: part.mimeType,
            fileSize: parseInt(part.body.size, 10) || 0,
          })
        } else if (part.parts) traverse(part.parts)
      }
    }
    if (payload?.parts) traverse(payload.parts)
    return { attachments, filenames }
  },
}))

const { parseMail } = await import("@/integrations/google/gmail-worker")

const b64 = (s: string) => Buffer.from(s).toString("base64")

const messageWithParts = (parts: any[]) => ({
  id: "msg-1",
  threadId: "thread-1",
  internalDate: "1700000000000",
  labelIds: ["INBOX"],
  payload: {
    mimeType: "multipart/mixed",
    headers: [
      { name: "From", value: "sender@example.com" },
      { name: "To", value: "recipient@example.com" },
      { name: "Subject", value: "Monthly report" },
    ],
    parts,
  },
})

afterAll(() => {
  mock.restore()
})

describe("parseMail PDF attachment counting", () => {
  test("returns insertedPdfCount and mailData for a message whose PDF is ingested", async () => {
    const message = messageWithParts([
      {
        mimeType: "text/plain",
        partId: "0",
        filename: "",
        body: { data: b64("Hello body") },
      },
      {
        mimeType: "application/pdf",
        partId: "1",
        filename: "report.pdf",
        body: { attachmentId: "att-ok", size: "4096" },
      },
    ])

    const result = await parseMail(message as any, {} as any, {} as any)

    expect(result.insertedPdfCount).toBe(1)
    expect(result.mailData.subject).toBe("Monthly report")
    expect(result.mailData.from).toBe("sender@example.com")
    expect(result.mailData.docId).toBe("msg-1")
    expect(insertMock).toHaveBeenCalled()
  })

  test("only counts PDF attachments that were successfully ingested", async () => {
    const message = messageWithParts([
      {
        mimeType: "application/pdf",
        partId: "1",
        filename: "good.pdf",
        body: { attachmentId: "att-ok", size: "4096" },
      },
      {
        mimeType: "application/pdf",
        partId: "2",
        filename: "broken.pdf",
        body: { attachmentId: "att-fail", size: "2048" },
      },
    ])

    const result = await parseMail(message as any, {} as any, {} as any)

    // good.pdf is inserted and counted; broken.pdf cannot be retrieved and is skipped
    expect(result.insertedPdfCount).toBe(1)
  })
})
