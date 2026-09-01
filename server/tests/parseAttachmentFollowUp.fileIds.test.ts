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
const NON_IMAGE_FILE_ID = "file-doc-1"
const SECOND_NON_IMAGE_FILE_ID = "file-doc-2"

const imageAttachment = {
  fileId: IMAGE_FILE_ID,
  fileName: "photo.png",
  fileType: "image/png",
  fileSize: 1024,
  isImage: true,
  createdAt: new Date("2024-01-01T00:00:00Z"),
}

const nonImageAttachment = {
  fileId: NON_IMAGE_FILE_ID,
  fileName: "report.pdf",
  fileType: "application/pdf",
  fileSize: 2048,
  isImage: false,
  createdAt: new Date("2024-01-01T00:00:00Z"),
}

const secondNonImageAttachment = {
  fileId: SECOND_NON_IMAGE_FILE_ID,
  fileName: "notes.txt",
  fileType: "text/plain",
  fileSize: 512,
  isImage: false,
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

describe("applyFollowUpContext non-image attachment routing", () => {
  beforeEach(() => {
    mockGetChatMessagesWithAuth.mockReset()
    mockGetAttachmentsByMessageId.mockReset()
    mockGetChatMessagesWithAuth.mockImplementation(async () => [
      userMessage("msg-1", []),
    ])
  })

  test("routes non-image attachment fileIds into fileIds, not imageAttachmentFileIds", async () => {
    mockGetAttachmentsByMessageId.mockImplementation(async () => [
      nonImageAttachment,
    ])

    const context = await applyFollowUpContext("chat-1", "user@example.com")

    expect(context.fileIds).toContain(NON_IMAGE_FILE_ID)
    expect(context.imageAttachmentFileIds).not.toContain(NON_IMAGE_FILE_ID)
  })

  test("never places non-image attachment fileIds into imageAttachmentFileIds in a mixed batch", async () => {
    mockGetAttachmentsByMessageId.mockImplementation(async () => [
      imageAttachment,
      nonImageAttachment,
      secondNonImageAttachment,
    ])

    const context = await applyFollowUpContext("chat-1", "user@example.com")

    expect(context.imageAttachmentFileIds).toEqual([IMAGE_FILE_ID])
    expect(context.imageAttachmentFileIds).not.toContain(NON_IMAGE_FILE_ID)
    expect(context.imageAttachmentFileIds).not.toContain(
      SECOND_NON_IMAGE_FILE_ID,
    )
    expect(context.fileIds).toContain(NON_IMAGE_FILE_ID)
    expect(context.fileIds).toContain(SECOND_NON_IMAGE_FILE_ID)
  })

  test("deduplicates nothing but keeps routing correct when message already has fileIds", async () => {
    mockGetChatMessagesWithAuth.mockImplementation(async () => [
      userMessage("msg-1", ["existing-file"]),
    ])
    mockGetAttachmentsByMessageId.mockImplementation(async () => [
      nonImageAttachment,
    ])

    const context = await applyFollowUpContext("chat-1", "user@example.com")

    expect(context.fileIds).toContain("existing-file")
    expect(context.fileIds).toContain(NON_IMAGE_FILE_ID)
    expect(context.imageAttachmentFileIds).not.toContain(NON_IMAGE_FILE_ID)
  })
})
