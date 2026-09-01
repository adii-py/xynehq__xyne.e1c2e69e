import { describe, expect, test, mock } from "bun:test"

const requestedEndpoints: string[] = []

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

import { getOutlookCounts } from "../integrations/microsoft/index"

const client = {} as any

describe("getOutlookCounts", () => {
  test("sums message totals across paginated responses", async () => {
    requestedEndpoints.length = 0
    // First request returns two messages plus a next-link; the follow-up
    // request returns three more messages and terminates pagination.
    graphHandler = async (endpoint: string) => {
      if (endpoint.startsWith("http")) {
        return { value: [{ id: "m3" }, { id: "m4" }, { id: "m5" }] }
      }
      return {
        value: [{ id: "m1" }, { id: "m2" }],
        "@odata.nextLink": "https://graph.example.com/next?token=abc",
      }
    }

    const result = await getOutlookCounts(client, "user@corp.example")

    expect(requestedEndpoints.length).toBe(2)
    expect(result.messagesTotal).toBe(5)
    expect(result.messagesExcludingPromotions).toBe(5)
  })

  test("returns zero counts when the messages request fails", async () => {
    graphHandler = async () => {
      throw new Error("rate limited")
    }

    const result = await getOutlookCounts(client, "user@corp.example")

    expect(result.messagesTotal).toBe(0)
    expect(result.messagesExcludingPromotions).toBe(0)
  })
})
