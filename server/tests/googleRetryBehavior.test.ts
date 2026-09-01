import { describe, expect, test, mock, afterAll, beforeEach } from "bun:test"

let driveFilesGet: any
let slidesPresentationsGet: any

mock.module("googleapis", () => ({
  google: {
    drive: () => ({
      files: {
        get: async (...args: any[]) => driveFilesGet(...args),
      },
    }),
    slides: () => ({
      presentations: {
        get: async (...args: any[]) => slidesPresentationsGet(...args),
      },
    }),
    docs: () => ({ documents: { get: async () => ({ data: {} }) } }),
    people: () => ({
      people: { connections: { list: async () => ({ data: {} }) } },
      otherContacts: { list: async () => ({ data: {} }) },
    }),
    sheets: () => ({ spreadsheets: {} }),
    admin: () => ({ users: { list: async () => ({ data: {} }) } }),
    calendar: () => ({ events: { list: async () => ({ data: {} }) } }),
    gmail: () => ({}),
    auth: { OAuth2: class {} },
  },
}))

import { getFile } from "@/integrations/google/utils"
import { getPresentationToBeIngested } from "@/integrations/google"
import { DriveEntity } from "@/shared/types"

describe("google api retry with backoff", () => {
  const originalSetTimeout = global.setTimeout

  beforeEach(() => {
    driveFilesGet = mock(async () => ({ data: {} }))
    slidesPresentationsGet = mock(async () => ({ data: { slides: [] } }))
    // Make exponential backoff delay resolve immediately for fast tests
    // @ts-ignore
    global.setTimeout = mock((fn: any) => {
      fn()
      return 0 as any
    })
  })

  afterAll(() => {
    // @ts-ignore
    global.setTimeout = originalSetTimeout
    mock.restore()
  })

  test("getFile recovers from a transient quota (429) error via retry", async () => {
    driveFilesGet.mockImplementationOnce(async () => {
      const err: any = new Error("Quota exceeded for quota metric")
      err.code = 429
      throw err
    })
    driveFilesGet.mockImplementationOnce(async () => ({
      data: { id: "file-1", name: "Board deck" },
    }))

    const result = await getFile({} as any, "file-1")

    expect(result).toEqual({ id: "file-1", name: "Board deck" })
    expect(driveFilesGet).toHaveBeenCalledTimes(2)
  })

  test("getPresentationToBeIngested recovers from a transient timeout error via retry", async () => {
    slidesPresentationsGet.mockImplementationOnce(async () => {
      const err: any = new Error("The operation timed out")
      throw err
    })
    slidesPresentationsGet.mockImplementationOnce(async () => ({
      data: {
        slides: [
          {
            pageElements: [
              {
                shape: {
                  text: {
                    textElements: [
                      { textRun: { content: " Hello slides " } },
                    ],
                  },
                },
              },
            ],
          },
        ],
      },
    }))

    const result = await getPresentationToBeIngested(
      {
        id: "presentation-1",
        name: "Q3 deck",
        webViewLink: "https://docs.google.com/presentation/d/presentation-1",
        mimeType: "application/vnd.google-apps.presentation",
        owners: [{ displayName: "Alice", emailAddress: "alice@x.com" }],
        permissions: [],
        createdAt: "2024-01-01T00:00:00.000Z",
        modifiedTime: "2024-01-01T00:00:00.000Z",
        parents: [],
      } as any,
      {} as any,
    )

    expect(result.docId).toBe("presentation-1")
    expect(result.title).toBe("Q3 deck")
    expect(result.entity).toBe(DriveEntity.Slides)
    expect(result.chunks.length).toBeGreaterThan(0)
    expect(slidesPresentationsGet).toHaveBeenCalledTimes(2)
  })
})
