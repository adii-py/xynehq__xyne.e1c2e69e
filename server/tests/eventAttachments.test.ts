import { mock, describe, test, expect } from "bun:test"

mock.module("@/server", () => ({ wsConnections: new Map() }))
mock.module("@/queue", () => ({ SaaSQueue: "ingestion-SaaS" }))

const loadGoogle = () => import("@/integrations/google")

describe("getAttachments (unchanged event binding helper)", () => {
  test("builds attachments info and filenames for multiple attachments", async () => {
    const google = await loadGoogle()
    const { attachmentsInfo, attachmentFilenames } = google.getAttachments([
      {
        fileId: "f1",
        title: "Agenda.pdf",
        mimeType: "application/pdf",
        fileUrl: "https://drive/x/f1",
      },
      {
        fileId: "f2",
        title: "Notes.docx",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        fileUrl: "https://drive/x/f2",
      },
    ])
    expect(attachmentFilenames).toEqual(["Agenda.pdf", "Notes.docx"])
    expect(attachmentsInfo).toEqual([
      {
        fileId: "f1",
        title: "Agenda.pdf",
        mimeType: "application/pdf",
        fileUrl: "https://drive/x/f1",
      },
      {
        fileId: "f2",
        title: "Notes.docx",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        fileUrl: "https://drive/x/f2",
      },
    ])
  })

  test("returns empty lists when there are no attachments", async () => {
    const google = await loadGoogle()
    const { attachmentsInfo, attachmentFilenames } = google.getAttachments([])
    expect(attachmentsInfo).toEqual([])
    expect(attachmentFilenames).toEqual([])
  })

  test("falls back to an empty filename when an attachment has no title", async () => {
    const google = await loadGoogle()
    const { attachmentFilenames } = google.getAttachments([{ fileId: "f3" }])
    expect(attachmentFilenames).toEqual([""])
  })
})
