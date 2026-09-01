import { describe, expect, test, mock } from "bun:test"

// ---------------------------------------------------------------------------
// Slack message ingestion - stable behavior
//
// Exercises the pre-existing message ingestion behaviour that is independent
// of attachment handling: messages without attachments, edited timestamps,
// mentions/reactions and messages carrying files that lack an id.
// ---------------------------------------------------------------------------

const insertedDocs: Array<{ doc: Record<string, unknown>; schema: string }> = []

const mkMock = (impl?: (...args: any[]) => any) => mock(impl ?? (async () => {}))

const vespaMock: Record<string, any> = {
  insertWithRetry: mkMock(async (doc: Record<string, unknown>, schema: string) => {
    insertedDocs.push({ doc, schema })
    return { status: 200 }
  }),
}

for (const name of [
  "insert", "GetDocument", "getDocumentOrNull", "UpdateDocument", "DeleteDocument",
  "searchCollectionRAG", "searchVespa", "searchVespaAgent", "searchVespaInFiles",
  "groupVespaSearch", "autocomplete", "deduplicateAutocomplete",
  "searchUsersByNamesAndEmails", "updateUserQueryHistory", "ifMailDocumentsExist",
  "IfMailDocExist", "SearchEmailThreads", "getItems", "getFolderItems",
  "getThreadItems", "SearchVespaThreads", "insertDataSource", "insertDataSourceFile",
  "getDataSourceByNameAndCreator", "fetchAllDataSourceFilesByName",
  "getDataSourcesByCreator", "checkIfDataSourceFileExistsByNameAndId",
  "getSlackUserDetails", "getTimestamp", "GetRandomDocument", "HybridDefaultProfile",
  "GetDocumentsByDocIds", "searchSlackInVespa", "getAllDocumentsForAgent",
  "ifDocumentsExist", "insertDocument", "insertUser", "UpdateEventCancelledInstances",
  "UpdateDocumentPermissions", "ifDocumentsExistInSchema",
  "ifDocumentsExistInChatContainer",
]) {
  if (!(name in vespaMock)) vespaMock[name] = mkMock()
}
vespaMock.default = vespaMock

mock.module("@/search/vespa", () => vespaMock)

const { insertChatMessage } = await import("../integrations/slack/channelIngest")

const baseMessage = {
  client_msg_id: "msg-200",
  ts: "1700000000.500000",
  text: "A plain message",
  team: "T123",
  user: "U456",
  reply_count: 2,
  reply_users_count: 3,
  thread_ts: "1700000000.450000",
  mentions: ["U999"],
  reactions: [{ name: "thumbsup", count: 4 }],
}

describe("slack message ingestion stable behaviour", () => {
  test("inserts a message with no attachments and an empty attachmentIds", async () => {
    insertedDocs.length = 0
    await insertChatMessage({} as any, { ...baseMessage } as any, "C789", "Amelia", "amelia", "https://img/amelia.png")

    const messageDoc = insertedDocs.find((d) => d.schema === "chat_message")
    expect(messageDoc).toBeDefined()
    expect(messageDoc!.doc.docId).toBe("msg-200")
    expect(messageDoc!.doc.text).toBe("A plain message")
    expect(messageDoc!.doc.teamId).toBe("T123")
    expect(messageDoc!.doc.userId).toBe("U456")
    expect(messageDoc!.doc.channelId).toBe("C789")
    expect(messageDoc!.doc.name).toBe("Amelia")
    expect(messageDoc!.doc.attachmentIds).toEqual([])
    expect(insertedDocs).toHaveLength(1)
  })

  test("uses edited timestamp when the message was edited", async () => {
    insertedDocs.length = 0
    const message = {
      ...baseMessage,
      edited: { ts: "1700000100.200000" },
    }
    await insertChatMessage({} as any, message as any, "C789", "Amelia", "amelia", "https://img/amelia.png")

    const messageDoc = insertedDocs.find((d) => d.schema === "chat_message")
    expect(messageDoc?.doc.updatedAt).toBe(1700000100.2)
  })

  test("skips a file without an id and still inserts the message", async () => {
    insertedDocs.length = 0
    const message = {
      ...baseMessage,
      text: "Message with broken file",
      files: [{ name: "orphan.bin", mimetype: "application/octet-stream", filetype: "bin", size: 10 }],
    }
    await insertChatMessage({} as any, message as any, "C789", "Amelia", "amelia", "https://img/amelia.png")

    const attachments = insertedDocs.filter((d) => d.schema === "chat_attachment")
    expect(attachments).toHaveLength(0)
    const messageDoc = insertedDocs.find((d) => d.schema === "chat_message")
    expect(messageDoc).toBeDefined()
    expect(messageDoc!.doc.text).toBe("Message with broken file")
    expect(messageDoc!.doc.attachmentIds).toEqual([])
  })
})
