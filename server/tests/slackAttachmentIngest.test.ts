import { describe, expect, test, mock } from "bun:test"

// ---------------------------------------------------------------------------
// Slack attachment ingestion test
//
// Verifies that when a Slack message that carries file attachments is ingested
// via the public `insertChatMessage` function, each attachment is persisted as
// a chat_attachment document and the resulting message is linked to those
// attachments through `attachmentIds`.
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
  client_msg_id: "msg-100",
  ts: "1700000000.500000",
  text: "Check out this file",
  team: "T123",
  user: "U456",
  reply_count: 0,
  reply_users_count: 0,
}

describe("slack attachment ingestion", () => {
  test("persists a chat_attachment document for each file on a message", async () => {
    insertedDocs.length = 0
    const message = {
      ...baseMessage,
      files: [
        {
          id: "F111",
          title: "Quarterly Report",
          name: "report.pdf",
          mimetype: "application/pdf",
          filetype: "pdf",
          size: 204800,
          permalink_public: "https://files.slack.com/pub/report.pdf",
          url_private: "https://files.slack.com/priv/report.pdf",
          url_private_download: "https://files.slack.com/priv/report.pdf?download=1",
          timestamp: 1700000000,
        },
      ],
    }

    await insertChatMessage({} as any, message as any, "C789", "Amelia", "amelia", "https://img/amelia.png")

    const attachmentDoc = insertedDocs.find((d) => d.schema === "chat_attachment")
    expect(attachmentDoc).toBeDefined()
    expect(attachmentDoc!.doc.docId).toBe("F111")
    expect(attachmentDoc!.doc.messageId).toBe("msg-100")
    expect(attachmentDoc!.doc.filename).toBe("report.pdf")
    expect(attachmentDoc!.doc.mimeType).toBe("application/pdf")
    expect(attachmentDoc!.doc.fileType).toBe("pdf")
    expect(attachmentDoc!.doc.title).toBe("Quarterly Report")
    expect(attachmentDoc!.doc.size).toBe(204800)
    expect(attachmentDoc!.doc.teamId).toBe("T123")
    expect(attachmentDoc!.doc.userId).toBe("U456")
  })

  test("links ingested attachments to the message via attachmentIds", async () => {
    insertedDocs.length = 0
    const message = {
      ...baseMessage,
      files: [
        { id: "F222", name: "a.png", mimetype: "image/png", filetype: "png", size: 1024, timestamp: 1700000000 },
        { id: "F333", name: "b.png", mimetype: "image/png", filetype: "png", size: 2048, timestamp: 1700000000 },
      ],
    }

    await insertChatMessage({} as any, message as any, "C789", "Amelia", "amelia", "https://img/amelia.png")

    const messageDoc = insertedDocs.find((d) => d.schema === "chat_message")
    expect(messageDoc?.doc.attachmentIds).toEqual(["F222", "F333"])
    const attachments = insertedDocs.filter((d) => d.schema === "chat_attachment")
    expect(attachments.map((a) => a.doc.docId)).toEqual(["F222", "F333"])
  })

  test("extracts thumbnail and dimensions metadata from the file", async () => {
    insertedDocs.length = 0
    const message = {
      ...baseMessage,
      files: [
        {
          id: "F444",
          name: "screenshot.png",
          mimetype: "image/png",
          filetype: "png",
          size: 5120,
          thumb_360: "https://files.slack.com/thumb_360.png",
          thumb_160: "https://files.slack.com/thumb_160.png",
          thumb_pdf: "https://files.slack.com/thumb_pdf.png",
          thumb_pdf_w: "800",
          thumb_pdf_h: "600",
          original_w: 1920,
          original_h: 1080,
          timestamp: 1700000000,
        },
      ],
    }

    await insertChatMessage({} as any, message as any, "C789", "Amelia", "amelia", "https://img/amelia.png")

    const attachmentDoc = insertedDocs.find((d) => d.schema === "chat_attachment")
    expect(attachmentDoc?.doc.thumbnailUrl).toBe("https://files.slack.com/thumb_pdf.png")
    expect(attachmentDoc?.doc.dimensions).toEqual([800, 600])
  })
})
