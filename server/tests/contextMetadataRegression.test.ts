import { answerMetadataContextMap } from "@/ai/context"
import { describe, expect, test } from "bun:test"

const mailFields = {
  sddocname: "mail",
  app: "gmail",
  entity: "email",
  docId: "mail-1",
  timestamp: 1710000000000,
  permissions: ["user@xyne.com"],
  subject: "Quarterly Results",
  from: "ceo@xyne.com",
  to: ["user@xyne.com"],
  labels: ["Important"],
  chunks: [],
  source: "vespa",
  documentid: "id:mail:mail-1",
}

const fileFields = {
  sddocname: "file",
  app: "google-drive",
  entity: "file",
  docId: "file-1",
  title: "Budget Spreadsheet",
  mimeType: "application/vnd.google-apps.spreadsheet",
  createdAt: 1710000000000,
  updatedAt: 1710000000000,
  permissions: ["user@xyne.com"],
  metadata: JSON.stringify({ parents: [] }),
  source: "vespa",
  documentid: "id:file:file-1",
  chunks: [],
}

describe("answerMetadataContextMap regression for unchanged schemas", () => {
  test("still renders metadata context for mail results", () => {
    const ctx = answerMetadataContextMap({ fields: mailFields, relevance: 0.5 } as never)

    expect(ctx).toContain("App: gmail")
    expect(ctx).toContain("Entity: email")
    expect(ctx).toContain("Subject: Quarterly Results")
    expect(ctx).toContain("From: ceo@xyne.com")
    expect(ctx).toContain("To: user@xyne.com")
  })

  test("still renders metadata context for file results", () => {
    const ctx = answerMetadataContextMap({ fields: fileFields, relevance: 0.5 } as never)

    expect(ctx).toContain("App: google-drive")
    expect(ctx).toContain("Entity: file")
    expect(ctx).toContain("Title: Budget Spreadsheet")
    expect(ctx).toContain("application/vnd.google-apps.spreadsheet")
  })
})
