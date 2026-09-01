import { describe, expect, test, mock } from "bun:test"

import VespaClient from "@/search/vespaClient"

// Regression coverage for the stable Vespa read boundary that Google Drive
// sync depends on: a document is read by its (schema, docId) pair and a
// missing document surfaces as an error. These behaviors are unaffected by
// the sync argument-order fix and must keep passing.

const mkUrl = (schema: string, docId: string) =>
  `http://0.0.0.0:8080/document/v1/namespace/${schema}/docid/${docId}`

describe("VespaClient.getDocument (Vespa read boundary)", () => {
  test("reads a document by (schema, docId) and returns its parsed content", async () => {
    const body = { id: "doc123", fields: { docId: "doc123", title: "hi" } }
    global.fetch = mock(async (url: any) => {
      expect(String(url)).toBe(mkUrl("file", "doc123"))
      return new Response(JSON.stringify(body), { status: 200 })
    })

    const client = new VespaClient()
    const doc = await client.getDocument({
      namespace: "namespace",
      schema: "file",
      docId: "doc123",
    })
    expect(doc).toEqual(body)
  })

  test("rejects when the requested document is not found (404)", async () => {
    global.fetch = mock(async () => new Response("Not Found", { status: 404 }))

    const client = new VespaClient()
    await expect(
      client.getDocument({ namespace: "namespace", schema: "file", docId: "x" }),
    ).rejects.toThrowError(/404/)
  })
})
