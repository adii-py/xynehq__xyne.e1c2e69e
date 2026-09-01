import { describe, expect, test, mock, beforeEach } from "bun:test"

// ----- Mock I/O dependencies before importing the gmail module -----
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

let profileHistoryId: unknown = "profile-123"
let nextPageToken = ""
let messages: any[] = []
let messageHistoryId = "msg-999"

const gmailClient = {
  users: {
    getProfile: mock(async () => ({
      data: typeof profileHistoryId === "string" ? { historyId: profileHistoryId } : {},
    })),
    messages: {
      list: mock(async () => ({
        data: { messages, nextPageToken },
      })),
      get: mock(async () => ({
        data: {
          id: "m1",
          threadId: "t1",
          internalDate: "1700000000000",
          historyId: messageHistoryId,
          payload: {
            mimeType: "text/plain",
            headers: [
              { name: "From", value: "Alice <alice@example.com>" },
              { name: "To", value: "bob@example.com" },
              { name: "Subject", value: "Hello" },
            ],
            body: { data: Buffer.from("hello body").toString("base64") },
          },
        },
      })),
    },
  },
}

mock.module("googleapis", () => ({
  google: {
    gmail: () => gmailClient,
  },
}))

const { handleGmailIngestion } = await import("@/integrations/google/gmail")

describe("gmail handleGmailIngestion historyId", () => {
  beforeEach(() => {
    profileHistoryId = "profile-123"
    nextPageToken = ""
    messages = []
    messageHistoryId = "msg-999"
  })

  test("sources the returned historyId from the account profile, not from a message", async () => {
    profileHistoryId = "profile-123"
    messageHistoryId = "msg-999"
    messages = [{ id: "m1" }]

    const result = await handleGmailIngestion({} as any, "user@example.com")

    expect(result).toBe("profile-123")
    expect(gmailClient.users.getProfile).toHaveBeenCalled()
  })

  test("returns the account historyId even when the mailbox has no messages", async () => {
    profileHistoryId = "7777"
    messages = []
    nextPageToken = ""

    const result = await handleGmailIngestion({} as any, "user@example.com")

    expect(result).toBe("7777")
  })

  test("rejects when the user profile returns no historyId", async () => {
    profileHistoryId = undefined
    messages = []

    await expect(
      handleGmailIngestion({} as any, "user@example.com"),
    ).rejects.toThrow()
  })
})
