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

const makePlainMessage = (threadId: string): gmail_v1.Schema$Message => ({
  id: "msg-2",
  threadId,
  internalDate: "1700000000000",
  payload: {
    mimeType: "text/plain",
    headers: [
      { name: "From", value: "sender@example.com" },
      { name: "To", value: "receiver@example.com" },
      { name: "Subject", value: "Hello there" },
    ],
    parts: [
      {
        mimeType: "text/plain",
        body: { data: Buffer.from("just a note").toString("base64") },
      },
    ],
  },
})

describe("gmail attachment parsing regression", () => {
  beforeEach(() => {
    insertedDocs = []
    statCalls = []
    chunkResult = []
  })

  test("indexes a valid non-empty PDF attachment with its extracted content", async () => {
    chunkResult = ["extracted paragraph one", "extracted paragraph two"]
    const msg = makePdfMessage("thread-STABLE")

    const mail = await parseMail(msg, {} as any, "user@example.com")

    expect(insertedDocs).toHaveLength(1)
    expect(insertedDocs[0].filename).toBe("report.pdf")
    expect(insertedDocs[0].docId).toBe("att-1")
    expect(insertedDocs[0].mailId).toBe("msg-1")
    expect(insertedDocs[0].chunks).toEqual([
      "extracted paragraph one",
      "extracted paragraph two",
    ])
    // Attachment ingestion is still counted for valid attachments.
    expect(statCalls).toHaveLength(1)
    expect(statCalls[0][0]).toBe("user@example.com")
    expect(mail.threadId).toBe("thread-STABLE")
  })

  test("parses a plain email with no attachments without indexing any attachment", async () => {
    const msg = makePlainMessage("thread-PLAIN")

    const mail = await parseMail(msg, {} as any, "user@example.com")

    expect(insertedDocs).toHaveLength(0)
    expect(statCalls).toHaveLength(0)
    expect(mail.subject).toBe("Hello there")
    expect(mail.from).toBe("sender@example.com")
    expect(mail.threadId).toBe("thread-PLAIN")
  })
})
