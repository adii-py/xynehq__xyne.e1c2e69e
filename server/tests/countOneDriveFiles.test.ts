import { describe, expect, test, mock } from "bun:test"

// Capture every endpoint that the implementation requests from the Graph API
// so we can assert on the composed $filter.
const requestedEndpoints: string[] = []

// Each test installs the response it wants through this handler; the mocked
// Graph client always delegates to it.
let graphHandler: ((endpoint: string) => Promise<unknown>) | null = null

mock.module("../integrations/microsoft/client", () => ({
  makeGraphApiCall: mock(async (_client: any, endpoint: string) => {
    requestedEndpoints.push(String(endpoint))
    if (graphHandler) return graphHandler(String(endpoint))
    return { value: [] }
  }),
  makeGraphApiCallWithHeaders: mock(async () => ({})),
  makePagedGraphApiCall: mock(async () => []),
  makeBetaGraphApiCall: mock(async () => ({})),
  createMicrosoftGraphClient: mock(() => ({})),
  downloadFileFromGraph: mock(async () => Buffer.from("")),
  updateMicrosoftGraphClient: mock(() => {}),
}))

import { countOneDriveFiles } from "../integrations/microsoft/index"

// A minimal stand-in for the MicrosoftGraphClient. countOneDriveFiles only
// forwards it to the (mocked) Graph API layer, so a plain object suffices.
const client = {} as any

describe("countOneDriveFiles", () => {
  test("counts files, not folders, when a drive mixes both", async () => {
    requestedEndpoints.length = 0
    graphHandler = async () => ({
      value: [
        { id: "f1", file: {}, name: "a.pdf" },
        { id: "f2", file: {}, name: "b.docx" },
        { id: "f3", file: {}, name: "c.pptx" },
        { id: "d1", folder: {}, name: "subfolder" },
        { id: "d2", folder: {}, name: "archive" },
      ],
    })

    const count = await countOneDriveFiles(client)

    // Exactly three of the five items are files (the two folders are not).
    expect(count).toBe(3)
  })

  test("returns zero instead of a sentinel when the Graph API fails", async () => {
    graphHandler = async () => {
      throw new Error("token expired")
    }

    const count = await countOneDriveFiles(client)
    expect(count).toBe(0)
  })

  test("joins start and end date filters with AND, not OR", async () => {
    requestedEndpoints.length = 0
    graphHandler = async () => ({ value: [] })

    await countOneDriveFiles(client, "user@corp.example", "2024-01-01", "2024-01-31")

    const endpoint = requestedEndpoints[requestedEndpoints.length - 1] ?? ""
    // Both bounds must be present in a single combined filter...
    expect(endpoint).toContain("lastModifiedDateTime+ge+2024-01-01T00%3A00%3A00.000Z")
    expect(endpoint).toContain("lastModifiedDateTime+lt+2024-02-01T00%3A00%3A00.000Z")
    // ...joined with "and" so the range is inclusive of both conditions.
    expect(endpoint).toContain("+and+")
    expect(endpoint).not.toContain("+or+")
  })
})
