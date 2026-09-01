import { describe, expect, mock, test } from "bun:test"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

// Mock the database and the knowledge-base data-access layer so the agent
// path support permission check can be exercised without a live database.
mock.module("@/db/connector", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: async () => [{ vespaDocId: "cl-collection-alpha" }],
      }),
    }),
  },
}))

mock.module("@/db/knowledgeBase", () => ({
  getCollectionFoldersItemIds: mock(async (itemIds: string[]) => {
    const vespaByItemId: Record<string, string> = {
      "folder-alpha-1": "clfd-folder-alpha-1",
      "file-alpha-a": "clf-file-alpha-a",
      "file-alpha-root": "clf-file-alpha-root",
      "file-beta-1": "clf-file-beta-1",
    }
    return itemIds
      .filter((id) => vespaByItemId[id])
      .map((id) => ({ vespaDocId: vespaByItemId[id] }))
  }),
  getCollectionFilesVespaIds: mock(async (fileIds: string[]) => {
    const vespaByFileId: Record<string, string> = {
      "file-alpha-a": "clf-file-alpha-a",
      "file-alpha-root": "clf-file-alpha-root",
      "file-beta-1": "clf-file-beta-1",
    }
    return fileIds
      .filter((id) => vespaByFileId[id])
      .map((id) => ({ vespaDocId: vespaByFileId[id] }))
  }),
  getAllFolderItems: mock(async () => []),
  getAllFolderIds: mock(async () => []),
  getAllCollectionAndFolderItems: mock(
    async (inputs: string[], _trx: unknown) => {
      const out = { fileIds: [] as string[], folderIds: [] as string[] }
      for (const input of inputs) {
        if (input === "cl-collection-alpha") {
          // file-alpha-a lives inside folder-alpha-1 (nested child of the collection)
          out.fileIds.push("file-alpha-root", "file-alpha-a")
          out.folderIds.push("folder-alpha-1")
        } else if (input === "cl-collection-beta") {
          out.fileIds.push("file-beta-1")
        } else if (input === "clfd-folder-alpha-1") {
          out.fileIds.push("file-alpha-a")
          out.folderIds.push("folder-alpha-1")
        } else if (input === "clf-file-alpha-a") {
          out.fileIds.push("file-alpha-a")
        }
      }
      return out
    },
  ),
}))

mock.module("@/search/vespaService", () => ({
  sharedVespaService: {},
}))

const { validateVespaIdInAgentIntegrations } = await import("@/search/utils")

const buildAgent = (itemIds: string[]) => ({
  appIntegrations: { knowledge_base: { selectedAll: false, itemIds } },
})

describe("agent path support permission check (collection scope)", () => {
  test("allows the collection's own vespaId when the collection is granted", async () => {
    const agent = buildAgent(["cl-collection-alpha"])
    expect(
      await validateVespaIdInAgentIntegrations(agent as any, "cl-collection-alpha"),
    ).toBe(true)
  })

  test("allows files at the root of a granted collection", async () => {
    const agent = buildAgent(["cl-collection-alpha"])
    expect(
      await validateVespaIdInAgentIntegrations(agent as any, "clf-file-alpha-root"),
    ).toBe(true)
  })

  test("allows files nested within folders of a granted collection", async () => {
    const agent = buildAgent(["cl-collection-alpha"])
    expect(
      await validateVespaIdInAgentIntegrations(agent as any, "clf-file-alpha-a"),
    ).toBe(true)
  })

  test("does not allow files belonging to a different collection", async () => {
    const agent = buildAgent(["cl-collection-alpha"])
    expect(
      await validateVespaIdInAgentIntegrations(agent as any, "clf-file-beta-1"),
    ).toBe(false)
  })
})
