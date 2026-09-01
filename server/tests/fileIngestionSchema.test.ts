import { describe, expect, test } from "bun:test"
import {
  VespaFieldsSchema,
  VespaFileSchema,
  Apps,
  DriveEntity,
} from "@/search/types"

/**
 * Google Drive file ingestion should no longer require a `chunk_embeddings`
 * tensor. Previously every ingested file carried an embeddings field that had
 * to be generated before indexing, and the file schema enforced its presence.
 * These tests assert that a file can now be ingested and validated without it.
 */
function fileIngestionPayload(extra: Record<string, unknown> = {}) {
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
    ...extra,
  }
}

describe("file ingestion without embedding vectors", () => {
  test("file schema accepts an ingestion payload with no chunk_embeddings field", () => {
    expect(() => VespaFileSchema.parse(fileIngestionPayload())).not.toThrow()
    const parsed = VespaFileSchema.parse(fileIngestionPayload())
    expect(parsed.title).toBe("Quarterly Budget")
    expect(parsed.chunks).toEqual([
      "First chunk content",
      "Second chunk content",
    ])
    expect(parsed.entity).toBe(DriveEntity.Docs)
  })

  test("fields union accepts a file document with no chunk_embeddings field", () => {
    const parsed = VespaFieldsSchema.parse(fileIngestionPayload())
    expect(parsed.sddocname).toBe("file")
    expect(parsed.entity).toBe(DriveEntity.Docs)
  })

  test("an empty legacy chunk_embeddings tensor no longer breaks validation", () => {
    // Some ingestion paths previously produced an empty embeddings tensor that
    // failed schema validation. With the field removed this must validate.
    expect(() =>
      VespaFileSchema.parse(fileIngestionPayload({ chunk_embeddings: {} })),
    ).not.toThrow()
  })
})
