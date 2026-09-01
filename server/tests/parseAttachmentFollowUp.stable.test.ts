import { beforeEach, describe, expect, mock, test } from "bun:test"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child() {
    return mockLogger
  },
}

const IMAGE_FILE_ID = "file-img-1"
const OTHER_IMAGE_FILE_ID = "file-img-2"

const imageAttachment = {
  fileId: IMAGE_FILE_ID,
  fileName: "photo.png",
  fileType: "image/png",
  fileSize: 1024,
  isImage: true,
  createdAt: new Date("2024-01-01T00:00:00Z"),
}

const otherImageAttachment = {
  fileId: OTHER_IMAGE_FILE_ID,
  fileName: "pic.jpg",
  fileType: "image/jpeg",
  fileSize: 2048,
  isImage: true,
  createdAt: new Date("2024-01-01T00:00:00Z"),
}

const mockGetChatMessagesWithAuth = mock(async () => [])
const mockGetAttachmentsByMessageId = mock(async () => [])

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  getLoggerWithChild: () => () => mockLogger,
  LogMiddleware: () => () => () => {},
  Subsystem: {
    Utils: "Utils",
    Db: "Db",
    Chat: "Chat",
    Api: "Api",
    Vespa: "Vespa",
    Workflow: "Workflow",
    Auth: "Auth",
    Integrations: "Integrations",
  },
}))

mock.module("@/db/client", () => ({
  db: {},
}))

mock.module("@/db/message", () => ({
  getChatMessagesWithAuth: mockGetChatMessagesWithAuth,
}))

mock.module("@/db/attachment", () => ({
  getAttachmentsByMessageId: mockGetAttachmentsByMessageId,
}))

const { applyFollowUpContext } = await import("@/utils/parseAttachment")

const userMessage = (externalId: string, fileIds: string[]) => ({
  externalId,
  messageRole: "user",
  fileIds,
  content: "hello",
  createdAt: new Date("2024-01-01T00:00:00Z"),
})

describe("applyFollowUpContext stable behavior", () => {
  beforeEach(() => {
    mockGetChatMessagesWithAuth.mockReset()
    mockGetAttachmentsByMessageId.mockReset()
    mockGetChatMessagesWithAuth.mockImplementation(async () => [
      userMessage("msg-1", []),
    ])
  })

  test("collects all image attachment fileIds into imageAttachmentFileIds", async () => {
    mockGetAttachmentsByMessageId.mockImplementation(async () => [
      imageAttachment,
      otherImageAttachment,
    ])

    const context = await applyFollowUpContext("chat-1", "user@example.com")

    expect(context.imageAttachmentFileIds).toEqual([
      IMAGE_FILE_ID,
      OTHER_IMAGE_FILE_ID,
    ])
    expect(context.attachmentMetadata).toHaveLength(2)
  })

  test("returns an empty context when there is no previous user message", async () => {
    mockGetChatMessagesWithAuth.mockImplementation(async () => [
      userMessage("msg-1", []),
      {
        externalId: "msg-2",
        messageRole: "assistant",
        fileIds: [],
        content: "no user before",
        createdAt: new Date("2024-01-01T00:00:05Z"),
      },
    ])

    const context = await applyFollowUpContext("chat-1", "user@example.com")

    expect(context.fileIds).toEqual([])
    expect(context.imageAttachmentFileIds).toEqual([])
    expect(context.attachmentMetadata).toEqual([])
  })

  test("preserves fileIds declared directly on the previous user message", async () => {
    mockGetChatMessagesWithAuth.mockImplementation(async () => [
      userMessage("msg-1", ["direct-file-1", "direct-file-2"]),
    ])
    mockGetAttachmentsByMessageId.mockImplementation(async () => [])

    const context = await applyFollowUpContext("chat-1", "user@example.com")

    expect(context.fileIds).toEqual(["direct-file-1", "direct-file-2"])
  })

  test("carries the previous user message's attachmentMetadata forward", async () => {
    mockGetAttachmentsByMessageId.mockImplementation(async () => [
      imageAttachment,
    ])

    const context = await applyFollowUpContext("chat-1", "user@example.com")

    expect(context.attachmentMetadata).toEqual([imageAttachment])
    expect(context.attachmentMetadata[0].fileId).toBe(IMAGE_FILE_ID)
  })

  test("returns an empty context when the DB layer throws", async () => {
    mockGetChatMessagesWithAuth.mockImplementation(async () => {
      throw new Error("db down")
    })

    const context = await applyFollowUpContext("chat-1", "user@example.com")

    expect(context.fileIds).toEqual([])
    expect(context.imageAttachmentFileIds).toEqual([])
    expect(context.attachmentMetadata).toEqual([])
  })
})
