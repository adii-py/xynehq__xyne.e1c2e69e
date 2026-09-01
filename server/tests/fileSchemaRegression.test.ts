import { describe, expect, test } from "bun:test"
import {
  VespaFileSchema,
  VespaUserSchema,
  Apps,
  DriveEntity,
  GooglePeopleEntity,
} from "@/search/types"

const validUser = {
  docId: "user-42",
  name: "Ada Lovelace",
  email: "ada@example.com",
  app: Apps.GoogleWorkspace,
  entity: GooglePeopleEntity.Contacts,
  creationTime: 1700000000,
  sddocname: "user",
  relevance: 1,
  source: "google-workspace",
  documentid: "user-42",
}

function filePayload() {
  return {
    docId: "file-abc123",
    title: "Quarterly Budget",
    url: "https://drive.google.com/file/d/abc123",
    app: Apps.GoogleDrive,
    entity: DriveEntity.Docs,
    chunks: ["First chunk content", "Second chunk content"],
    owner: "Ada Lovelace",
    ownerEmail: "ada@example.com",
    photoLink: "https://photos.example.com/ada",
    permissions: [],
    mimeType: "application/vnd.google-apps.document",
    sddocname: "file",
    relevance: 1,
    source: "google-drive",
    documentid: "file-abc123",
  }
}

describe("vespa file/user schema validation (stable behavior)", () => {
  test("user schema still validates a valid user contact", () => {
    expect(() => VespaUserSchema.parse(validUser)).not.toThrow()
    const parsed = VespaUserSchema.parse(validUser)
    expect(parsed.email).toBe("ada@example.com")
  })

  test("user schema still rejects an invalid email", () => {
    expect(() => VespaUserSchema.parse({ ...validUser, email: "not-an-email" })).toThrow()
  })

  test("file schema still enforces its required fields (missing title rejected)", () => {
    const { title: _title, ...missingTitle } = filePayload()
    expect(() => VespaFileSchema.parse(missingTitle)).toThrow()
  })
})
