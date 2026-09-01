import { describe, test, expect, mock, afterAll } from "bun:test"
process.env.ENCRYPTION_KEY ||= "YWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWE="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ||= "YmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmJiYmI="


/**
 * Held-out behavioral tests for the agent getItems query fix.
 *
 * These exercise the public `getItems` / `searchVespaAgent` wrappers in
 * @/search/vespa and assert the observable contract: Drive folder/file
 * selections are resolved into `driveIds` and knowledge-base selections are
 * resolved into `processedCollectionSelections` before reaching the Vespa
 * client. Only I/O boundaries (the underlying Vespa client and DB lookups)
 * are mocked.
 */

type Store = {
  itemsParams?: any
  agentArgs?: any[]
}

function makeService(store: Store) {
  const handler = {
    get(_target: any, prop: string) {
      if (prop === "getItems") {
        store.itemsParams = undefined
        return mock(async (params: any) => {
          store.itemsParams = params
          return { root: { children: [] } }
        })
      }
      if (prop === "getFolderItems") {
        return mock(async (ids: string[]) => {
          return {
            root: {
              children: [
                { fields: { docId: "drive-file-a", entity: "file" } },
                { fields: { docId: "drive-file-b", entity: "file" } },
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

// I/O boundaries only: the real Vespa client and the knowledge-base DB lookups.
mock.module("@/search/vespaService", () => ({ sharedVespaService }))
mock.module("@/db/knowledgeBase", () => ({
  getCollectionFilesVespaIds: async (ids: string[]) =>
    ids.map((id) => ({ id, vespaDocId: `vespa-${id}` })),
  getAllFolderIds: async () => [],
  getCollectionFoldersItemIds: async () => [],
  getAllCollectionAndFolderItems: async () => ({ fileIds: [], folderIds: [] }),
}))

describe("getItems query resolution", () => {
  afterAll(() => mock.restore())

  test("getItems resolves Google Drive folder/file selections into driveIds", async () => {
    const { getItems } = await import("@/search/vespa")
    const result = await getItems({
      email: "engineer@example.com",
      schema: [],
      app: null,
      entity: null,
      queryString: "budget approval",
      limit: 10,
      offset: 0,
      asc: false,
      intent: {},
      selectedItem: { "google-drive": ["drive-folder-1"] },
    })

    expect(store.itemsParams).toBeDefined()
    // The underlying Vespa client must receive the resolved drive IDs.
    expect(store.itemsParams.driveIds).toContain("drive-folder-1")
    expect(store.itemsParams.driveIds).toContain("drive-file-a")
    expect(store.itemsParams.driveIds).toContain("drive-file-b")
    // Original selections still forwarded alongside.
    expect(store.itemsParams.selectedItem["google-drive"]).toContain(
      "drive-folder-1",
    )
    expect(result.root.children).toEqual([])
  })

  test("getItems resolves knowledge-base file selections into processedCollectionSelections", async () => {
    const { getItems } = await import("@/search/vespa")
    await getItems({
      email: "engineer@example.com",
      schema: [],
      app: null,
      entity: null,
      queryString: "onboarding runbooks",
      limit: 5,
      offset: 0,
      asc: false,
      intent: {},
      collectionSelections: [{ collectionFileIds: ["kb-file-42"] }],
    })

    expect(store.itemsParams).toBeDefined()
    // Collection file ids must be translated to their Vespa document ids.
    expect(
      store.itemsParams.processedCollectionSelections.collectionFileIds,
    ).toEqual(["vespa-kb-file-42"])
  })

  test("getItems tolerates missing Drive/config selections without erroring", async () => {
    const { getItems } = await import("@/search/vespa")
    await getItems({
      email: "engineer@example.com",
      schema: [],
      app: null,
      entity: null,
      queryString: "weekly digest",
      limit: 10,
      offset: 0,
      asc: false,
      intent: {},
    })

    expect(store.itemsParams).toBeDefined()
    // No drive selections -> resolved drive id list is present and empty.
    expect(store.itemsParams.driveIds).toEqual([])
  })
})
