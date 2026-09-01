import { describe, expect, test } from "bun:test"
import { Apps, DriveEntity } from "@xyne/vespa-ts/types"
import { extractDriveIds } from "@/search/utils"
import { sharedVespaService } from "@/search/vespaService"

type Child = { entity: string; docId: string }

function mockFolderTree(
  source: Record<string, Child[]>,
  onCalls?: (ids: string[]) => void,
) {
  const svc = sharedVespaService as unknown as {
    getFolderItems: (ids: string[]) => Promise<unknown>
  }
  svc.getFolderItems = async (ids: string[]) => {
    onCalls?.(ids)
    const id = ids[0]
    const children = (source[id] || []).map((f) => ({
      fields: { entity: f.entity, docId: f.docId },
    }))
    return { root: { children } }
  }
}

describe("extractDriveIds folder recursion", () => {
  test("collects files nested inside selected subfolders", async () => {
    mockFolderTree({
      rootFolder: [
        { entity: DriveEntity.Folder, docId: "subDir" },
        { entity: DriveEntity.Docs, docId: "fileB" },
      ],
      subDir: [{ entity: DriveEntity.Sheets, docId: "deepFile" }],
    })
    const result = await extractDriveIds(
      { selectedItem: { [Apps.GoogleDrive]: ["rootFolder"] } },
      "user@x.com",
    )
    expect(result).toContain("deepFile")
    expect(result).toContain("fileB")
  })

  test("does not treat a plain file as a traversable folder", async () => {
    mockFolderTree({
      rootFolder: [{ entity: DriveEntity.Docs, docId: "fileX" }],
      // A file must not be descended into, so children of a file are never collected.
      fileX: [{ entity: DriveEntity.Docs, docId: "phantomChild" }],
    })
    const result = await extractDriveIds(
      { selectedItem: { [Apps.GoogleDrive]: ["rootFolder"] } },
      "user@x.com",
    )
    expect(result).toContain("fileX")
    expect(result).not.toContain("phantomChild")
  })
})
