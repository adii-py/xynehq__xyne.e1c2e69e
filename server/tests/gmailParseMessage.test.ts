import { describe, expect, test, mock } from "bun:test"

const loggerMock = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  trace: mock(() => {}),
  child: mock(() => loggerMock),
}
mock.module("@/logger", () => ({ getLogger: () => loggerMock }))
mock.module("@/search/vespa", () => ({
  insert: mock(async () => {}),
}))
mock.module("googleapis", () => ({
  google: {
    gmail: () => ({
      users: {
        getProfile: mock(async () => ({ data: {} })),
        messages: {
          list: mock(async () => ({ data: {} })),
          get: mock(async () => ({ data: {} })),
        },
      },
    }),
  },
}))

const { parseMail } = await import("@/integrations/google/gmail")

const base64 = (s: string) => Buffer.from(s).toString("base64")

describe("gmail parseMail", () => {
  test("parses a plain-text email into a structured Mail", () => {
    const message = {
      id: "msg1",
      threadId: "thread1",
      internalDate: "1700000000000",
      payload: {
        mimeType: "multipart/alternative",
        headers: [
          { name: "From", value: "Alice <alice@example.com>" },
          { name: "To", value: "bob@example.com, Carol <carol@example.com>" },
          { name: "Cc", value: "cc@example.com" },
          { name: "Subject", value: "Important Update" },
        ],
        parts: [
          {
            mimeType: "text/plain",
            body: { data: base64("Meeting at 3pm.") },
          },
        ],
      },
    }

    const mail = parseMail(message as any)

    expect(mail.docId).toBe("msg1")
    expect(mail.threadId).toBe("thread1")
    expect(mail.from).toBe("alice@example.com")
    expect(mail.to).toEqual(["bob@example.com", "carol@example.com"])
    expect(mail.cc).toEqual(["cc@example.com"])
    expect(mail.subject).toBe("Important Update")
    expect(mail.permissions).toContain("alice@example.com")
    expect(mail.permissions).toContain("bob@example.com")
    expect(mail.entity).toBe("mail")
    expect(mail.timestamp).toBe(1700000000000)
    expect(mail.chunks.length).toBeGreaterThan(0)
  })

  test("converts html body to text and extracts attachments", () => {
    const message = {
      id: "msg2",
      threadId: "thread2",
      internalDate: "1700000000000",
      payload: {
        mimeType: "multipart/mixed",
        headers: [
          { name: "From", value: "sender@example.com" },
          { name: "Subject", value: "with attachment" },
        ],
        parts: [
          {
            mimeType: "text/html",
            body: { data: base64("<p>Hello <b>there</b></p>") },
          },
          {
            mimeType: "application/pdf",
            filename: "report.pdf",
            body: { attachmentId: "att1", size: "1234" },
          },
        ],
      },
    }

    const mail = parseMail(message as any)

    expect(mail.from).toBe("sender@example.com")
    expect(mail.attachmentFilenames).toEqual(["report.pdf"])
    expect(mail.attachments).toContainEqual({
      fileType: "application/pdf",
      fileSize: 1234,
    })
    expect(mail.chunks.join(" ").toLowerCase()).toContain("hello")
  })
})
