import { describe, expect, test, mock, beforeEach } from "bun:test"

// ---------------------------------------------------------------------------
// Held-out behavioral tests for the Gmail ingestion worker's stat reporting.
//
// Attachment ("Mail_Attachments") stats must be reported via the worker's
// Stats message (with an explicit statType) rather than being mutated directly
// inside the per-message parse step.
// ---------------------------------------------------------------------------

const postedStats: Array<Record<string, unknown>> = []
let inbox: any[] = []
const postMessageStub = (msg: Record<string, unknown>) => {
  postedStats.push(msg)
}
;(globalThis as any).postMessage = postMessageStub

mock.module("@/search/vespa", () => ({
  insert: mock(() => Promise.resolve()),
}))

mock.module("googleapis", () => {
  const gmail = {
    users: {
      getProfile: mock(() => Promise.resolve({ data: { historyId: "12345" } })),
      messages: {
        list: mock(() =>
          Promise.resolve({ data: { messages: inbox, nextPageToken: "" } }),
        ),
        get: mock(({ id }: any) =>
          Promise.resolve({ data: inbox.find((m: any) => m.id === id) }),
        ),
      },
    },
  }
  return { google: { gmail: () => gmail }, gmail_v1: {} }
})

const realParseAttachments = (payload: any) => {
  const attachments: any[] = []
  const filenames: string[] = []
  const traverseParts = (parts: any[]) => {
    for (const part of parts) {
      if (part.filename && part.body && part.body.attachmentId) {
        filenames.push(part.filename)
        attachments.push({
          fileType: part.mimeType || "application/octet-stream",
          fileSize: parseInt(part.body.size, 10) || 0,
        })
      } else if (part.parts) {
        traverseParts(part.parts)
      }
    }
  }
  if (payload.parts) traverseParts(payload.parts)
  return { attachments, filenames }
}

mock.module("@/integrations/google/worker-utils", () => ({
  getGmailAttachmentChunks: mock(() => Promise.resolve(["chunk text"])),
  parseAttachments: realParseAttachments,
}))

const { handleGmailIngestion, parseMail } = await import(
  "@/integrations/google/gmail-worker"
)
const { serviceAccountTracker, oAuthTracker, StatType } = await import(
  "@/integrations/google/tracking"
)

function makeMessage(id: string, attachmentCount: number, mime = "image/png") {
  const parts: any[] = []
  for (let i = 0; i < attachmentCount; i++) {
    parts.push({
      partId: String(i),
      mimeType: mime,
      filename: `file${id}-${i}.bin`,
      body: { attachmentId: `att-${id}-${i}`, size: "100" },
    })
  }
  return {
    id,
    threadId: `thread-${id}`,
    internalDate: "1700000000000",
    labelIds: ["INBOX"],
    payload: {
      mimeType: "multipart/mixed",
      headers: [
        { name: "From", value: "sender@example.com" },
        { name: "To", value: "recv@example.com" },
        { name: "Subject", value: "Test" },
        { name: "Date", value: "Tue, 14 Nov 2023 10:00:00 GMT" },
      ],
      parts,
    },
  }
}

describe("Gmail ingestion worker stats", () => {
  beforeEach(() => {
    postedStats.length = 0
    inbox = []
    serviceAccountTracker.userStats = {}
    oAuthTracker.userStats = {}
  })

  test("reports attachment and mail counts via worker Stats messages", async () => {
    // Two messages: one with 2 attachments, one with 1 attachment.
    inbox = [makeMessage("1", 2), makeMessage("2", 1)]

    await handleGmailIngestion({} as any, "user@example.com")

    const mailStat = postedStats.find(
      (s) => s.statType === StatType.Mail_Attachments,
    )
    const gmailStat = postedStats.find((s) => s.statType === StatType.Gmail)

    // A dedicated Mail_Attachments stat must be emitted with the total number
    // of attachments parsed across the batch.
    expect(mailStat).toBeTruthy()
    expect(mailStat!.userEmail).toBe("user@example.com")
    expect(mailStat!.count).toBe(3)

    // The Gmail stat reflects the number of ingested messages for the batch.
    expect(gmailStat).toBeTruthy()
    expect(gmailStat!.userEmail).toBe("user@example.com")
    expect(gmailStat!.count).toBe(2)
  })

  test("emits a Mail_Attachments stat of zero when a batch has no attachments", async () => {
    // Edge case: a message with no attachments should still report an
    // (aggregated) Mail_Attachments stat rather than silently dropping it.
    inbox = [makeMessage("3", 0)]

    await handleGmailIngestion({} as any, "user@example.com")

    const mailStat = postedStats.find(
      (s) => s.statType === StatType.Mail_Attachments,
    )
    expect(mailStat).toBeTruthy()
    expect(mailStat!.count).toBe(0)
  })

  test("parseMail does not directly mutate the attachment tracker", async () => {
    // The per-message parse step must no longer write to the ingestion tracker
    // directly; stats are now only delivered through the worker message.
    const mail = await parseMail(
      makeMessage("4", 2, "application/pdf"),
      {} as any,
      "user@example.com",
    )
    expect(mail.attachments.length).toBe(2)
    const userStats = serviceAccountTracker.userStats["user@example.com"]
    expect(userStats?.mailAttachmentCount ?? 0).toBe(0)
  })
})
