import { describe, expect, test, mock, beforeEach } from "bun:test"

const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockLogger,
}

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
}))

const mockVespa = {
  ifMailDocumentsExist: mock(() => Promise.resolve({})),
  insert: mock(() => Promise.resolve()),
}

mock.module("@/search/vespa", () => mockVespa)

const { parseMail } = await import("@/integrations/google/gmail")

const makeHeaders = (extra: Record<string, string> = {}) => {
  const base: Record<string, string> = {
    From: "sender@example.com",
    To: "recipient@example.com",
    Subject: "Quarterly report",
    "Message-Id": "<msg-123@example.com>",
    Date: "Tue, 15 Aug 2023 10:00:00 +0000",
  }
  return Object.entries({ ...base, ...extra }).map(([name, value]) => ({
    name,
    value,
  }))
}

const makeMessage = (overrides: Record<string, unknown> = {}) => {
  return {
    id: "msg-body-id-1",
    threadId: "thread-1",
    internalDate: "1500000000000",
    labelIds: ["INBOX"],
    payload: {
      mimeType: "text/plain",
      headers: makeHeaders(),
      body: {
        data: Buffer.from("Hello world body").toString("base64"),
      },
    },
    ...overrides,
  }
}

describe("gmail parseMail duplicate detection by mailId", () => {
  beforeEach(() => {
    mockVespa.ifMailDocumentsExist.mockReset()
    mockVespa.insert.mockReset()
  })

  test("returns exist=true and skips attachments when mailId already exists in Vespa", async () => {
    const mailId = "msg-123@example.com"
    mockVespa.ifMailDocumentsExist.mockImplementation(async () => ({
      [mailId]: { exists: true, updatedAt: 1690000000000 },
    }))

    const gmail: any = {}
    const result = await parseMail(makeMessage(), gmail as any, "user@example.com", {} as any)

    expect(result.exist).toBe(true)
    expect(result.mailData.mailId).toBe(mailId)
    expect(result.mailData.attachmentFilenames).toEqual([])
    expect(result.mailData.attachments).toEqual([])
    expect(mockVespa.ifMailDocumentsExist).toHaveBeenCalledWith([mailId])
  })

  test("recovers with exist=false when the existence check throws", async () => {
    mockVespa.ifMailDocumentsExist.mockImplementation(async () => {
      throw new Error("vespa unavailable")
    })

    const gmail: any = {}
    const result = await parseMail(makeMessage(), gmail as any, "user@example.com", {} as any)

    // A transient failure in the existence pre-check must not block ingestion.
    expect(result.exist).toBe(false)
    expect(result.mailData.mailId).toBe("msg-123@example.com")
    expect(result.mailData.subject).toBe("Quarterly report")
    expect(result.mailData.from).toBe("sender@example.com")
  })

  test("returns exist=false and sets mailId from Message-Id header for a new mail", async () => {
    const mailId = "msg-123@example.com"
    mockVespa.ifMailDocumentsExist.mockImplementation(async () => ({
      [mailId]: { exists: false, updatedAt: null },
    }))

    const gmail: any = {}
    const result = await parseMail(makeMessage(), gmail as any, "user@example.com", {} as any)

    expect(result.exist).toBe(false)
    expect(result.mailData.mailId).toBe(mailId)
    expect(result.mailData.docId).toBe("msg-body-id-1")
  })

  test("falls back to the message id when no Message-Id header is present", async () => {
    const msg = makeMessage()
    msg.payload.headers = makeHeaders({ "Message-Id": "" })
    mockVespa.ifMailDocumentsExist.mockImplementation(async () => ({}))

    const gmail: any = {}
    const result = await parseMail(msg as any, gmail as any, "user@example.com", {} as any)

    expect(result.exist).toBe(false)
    expect(result.mailData.mailId).toBe("msg-body-id-1")
  })
})
