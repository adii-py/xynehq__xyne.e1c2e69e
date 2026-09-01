import { describe, test, expect, mock, afterAll } from "bun:test"
process.env.ENCRYPTION_KEY ||= "YWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWE="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ||= "YmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmI="


/**
 * Held-out regression tests for adjacent STABLE behavior.
 *
 * `searchVespaAgent` has long resolved Drive folder selections into
 * `driveIds` and knowledge-base selections into `processedCollectionSelections`
 * before forwarding them to the Vespa client. These cases verify that stable
 * contract continues to hold and are unaffected by the getItems fix.
 */

type Store = {
  agentArgs?: any[]
}

function makeService(store: Store) {
  const handler = {
    get(_target: any, prop: string) {
      if (prop === "getFolderItems") {
        return mock(async (ids: string[]) => {
          return {
            root: {
              children: [
                { fields: { docId: "agent-file-1", entity: "file" } },
                { fields: { docId: "agent-file-2", entity: "file" } },
              ],
            },
          }
        })
      }
      if (prop === "searchVespaAgent") {
        return mock(async (...args: any[]) => {
          store.agentArgs = args
          return { root: { children: [] } }
        })
      }
      return mock(async () => ({}))
    },
  }
  return new Proxy({}, handler)
}

const store: Store = {}
const sharedVespaService = makeService(store)

mock.module("@/search/vespaService", () => ({ sharedVespaService }))
mock.module("@/db/knowledgeBase", () => ({
  getCollectionFilesVespaIds: async (ids: string[]) =>
    ids.map((id) => ({ id, vespaDocId: `vespa-${id}` })),
  getAllFolderIds: async () => [],
  getCollectionFoldersItemIds: async () => [],
  getAllCollectionAndFolderItems: async () => ({ fileIds: [], folderIds: [] }),
}))

describe("searchVespaAgent stable resolution", () => {
  afterAll(() => mock.restore())

  test("resolves Drive selections into driveIds for the agent query", async () => {
    const { searchVespaAgent } = await import("@/search/vespa")
    await searchVespaAgent(
      "find the budget file",
      "engineer@example.com",
      null,
      null,
      [],
      { selectedItem: { "google-drive": ["agent-root-folder"] } },
    )

    const forwarded = store.agentArgs?.[5]
    expect(Array.isArray(forwarded.driveIds)).toBe(true)
    expect(forwarded.driveIds).toContain("agent-root-folder")
    expect(forwarded.driveIds).toContain("agent-file-1")
    expect(forwarded.driveIds).toContain("agent-file-2")
  })

  test("resolves knowledge-base selections alongside Drive selections", async () => {
    const { searchVespaAgent } = await import("@/search/vespa")
    await searchVespaAgent(
      "find onboarding docs",
      "engineer@example.com",
      null,
      null,
      [],
      {
        selectedItem: { "google-drive": ["agent-vault"] },
        collectionSelections: [{ collectionFileIds: ["kb-file-7"] }],
      },
    )

    const forwarded = store.agentArgs?.[5]
    expect(forwarded.processedCollectionSelections).toBeDefined()
    expect(
      forwarded.processedCollectionSelections.collectionFileIds,
    ).toEqual(["vespa-kb-file-7"])
  })
})
