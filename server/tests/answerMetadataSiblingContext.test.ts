import { answerMetadataContextMap } from "@/ai/context"
import { describe, expect, test } from "bun:test"

const dateForAI = "2024-01-15"
const userTimeZone = "America/New_York"

const fileFields: any = {
  sddocname: "file",
  docId: "file-1",
  app: "Google Drive",
  entity: "drive",
  title: "Quarterly Report",
  metadata: { parents: [{ folderName: "Finance" }] },
  owner: "Alice",
  ownerEmail: "alice@example.com",
  mimeType: "application/pdf",
}

const mailFields: any = {
  sddocname: "mail",
  docId: "mail-1",
  app: "Gmail",
  entity: "mail",
  subject: "Project update",
  from: "alice@example.com",
  to: ["bob@example.com"],
  cc: ["carol@example.com"],
  labels: ["work"],
}

describe("answerMetadataContextMap sibling schemas", () => {
  test("renders file metadata context", () => {
    const out = answerMetadataContextMap(
      { fields: fileFields } as any,
      dateForAI,
      userTimeZone,
    )
    expect(out).toContain("App: Google Drive")
    expect(out).toContain("Title: Quarterly Report")
    expect(out).toContain("Owner: Alice")
    expect(out).toContain("parent FolderName: Finance")
    expect(out).toContain("Mime Type: application/pdf")
  })

  test("renders mail metadata context", () => {
    const out = answerMetadataContextMap(
      { fields: mailFields } as any,
      dateForAI,
      userTimeZone,
    )
    expect(out).toContain("App: Gmail")
    expect(out).toContain("Subject: Project update")
    expect(out).toContain("From: alice@example.com")
    expect(out).toContain("To: bob@example.com")
    expect(out).toContain("Cc: carol@example.com")
  })
})
