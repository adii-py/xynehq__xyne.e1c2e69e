import { describe, expect, test, mock, beforeEach } from "bun:test"

const mockPinoLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  trace: mock(() => {}),
  fatal: mock(() => {}),
  child: () => mockPinoLogger,
}
mock.module("@/logger", () => ({
  getLogger: () => mockPinoLogger,
  LogMiddleware: () => async (c: any, next: () => any) => {
    await next()
  },
}))

let insertedDocs: any[] = []
let statCalls: any[] = []
// Mutable so each test can control whether the attachment can be parsed.
let chunkResult: string[] | null = []

mock.module("@/search/vespa", () => ({
  insert: async (doc: any) => {
    insertedDocs.push(doc)
  },
}))
mock.module("@/integrations/google/tracking", () => ({
  StatType: { Mail_Attachments: "mailAttachmentCount" },
  updateUserStats: async (...args: any[]) => {
    statCalls.push(args)
  },
}))
mock.module("@/integrations/google/worker-utils", () => ({
  getGmailAttachmentChunks: async () => chunkResult,
  parseAttachments: () => ({ attachments: [], filenames: [] }),
}))

import { parseMail } from "@/integrations/google/gmail"
import type { gmail_v1 } from "googleapis"

const makePdfMessage = (threadId: string): gmail_v1.Schema$Message => ({
  id: "msg-1",
  threadId,
  internalDate: "1700000000000",
  payload: {
    mimeType: "multipart/mixed",
    headers: [
      { name: "From", value: "sender@example.com" },
      { name: "To", value: "receiver@example.com" },
      { name: "Subject", value: "Quarterly report" },
    ],
    parts: [
      {
        mimeType: "application/pdf",
        filename: "report.pdf",
        body: { attachmentId: "att-1", size: "5120" },
      },
    ],
  },
})

describe("gmail attachment parsing: threadId + skip unparseable PDFs", () => {
  beforeEach(() => {
    insertedDocs = []
    statCalls = []
    chunkResult = []
  })

  test("includes the email's threadId in the indexed attachment document", async () => {
    chunkResult = ["extracted pdf content"]
    const msg = makePdfMessage("thread-ABC")

    await parseMail(msg, {} as any, "user@example.com")

    expect(insertedDocs).toHaveLength(1)
    expect(insertedDocs[0].threadId).toBe("thread-ABC")
    expect(insertedDocs[0].filename).toBe("report.pdf")
    expect(insertedDocs[0].docId).toBe("att-1")
  })

  test("skips indexing an attachment whose content could not be parsed (empty/password-protected PDF)", async () => {
    chunkResult = null
    const msg = makePdfMessage("thread-DEF")

    await parseMail(msg, {} as any, "user@example.com")

    expect(insertedDocs).toHaveLength(0)
  })

  test("does not increment attachment stats for a skipped unparseable attachment", async () => {
    chunkResult = null
    const msg = makePdfMessage("thread-GHI")

    await parseMail(msg, {} as any, "user@example.com")

    expect(insertedDocs).toHaveLength(0)
    expect(statCalls).toHaveLength(0)
  })
})
