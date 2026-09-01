import { describe, expect, test, mock, beforeEach } from "bun:test"
import { extractNamesFromIntent } from "@/api/chat/utils"

const searchVespa = mock((..._args: unknown[]) => {
  return { root: { children: [] } }
})

mock.module("@/search/vespa", () => ({
  searchVespa,
  searchVespaInFiles: mock(() => ({ root: { children: [] } })),
  getItems: mock(() => ({})),
  GetDocumentsByDocIds: mock(() => []),
  searchSlackInVespa: mock(() => ({ root: { children: [] } })),
  getDocumentOrNull: mock(() => null),
  searchVespaAgent: mock(() => ({ root: { children: [] } })),
  GetDocument: mock(() => null),
  SearchEmailThreads: mock(() => ({ root: { children: [] } })),
  SearchVespaThreads: mock(() => ({ root: { children: [] } })),
  DeleteDocument: mock(() => ({})),
  searchCollectionRAG: mock(() => ({ root: { children: [] } })),
}))

const extractEmailsFromContext = mock(() => ({ emails: [] }))

mock.module("@/ai/provider", () => ({
  extractEmailsFromContext,
  baselineRAGJsonStream: mock(() => {}),
  generateSearchQueryOrAnswerFromConversation: mock(() => {}),
  generateTitleUsingQuery: mock(() => {}),
  jsonParseLLMOutput: mock((x: string) => x),
  mailPromptJsonStream: mock(() => {}),
  queryRewriter: mock(() => {}),
  meetingPromptJsonStream: mock(() => {}),
  generateFollowUpQuestions: mock(() => {}),
  webSearchQuestion: mock(() => {}),
  getDeepResearchResponse: mock(() => {}),
}))

import { resolveNamesToEmails } from "@/api/chat/chat"

describe("extractNamesFromIntent (stable helper)", () => {
  test("extracts and deduplicates from/to/cc/bcc", () => {
    const intent = {
      from: ["a@x.com", "a@x.com"],
      to: ["Jane Doe", "Bob Jones"],
      cc: ["cc@x.com"],
      bcc: [],
    }
    expect(extractNamesFromIntent(intent)).toEqual({
      from: ["a@x.com"],
      to: ["Jane Doe", "Bob Jones"],
      cc: ["cc@x.com"],
    })
  })

  test("returns empty object for empty or missing participant fields", () => {
    expect(extractNamesFromIntent({})).toEqual({})
    expect(extractNamesFromIntent({ to: [] })).toEqual({})
    expect(extractNamesFromIntent(undefined)).toEqual({})
    expect(extractNamesFromIntent(null)).toEqual({})
  })
})

describe("resolveNamesToEmails stable skip behavior", () => {
  beforeEach(() => {
    searchVespa.mockClear()
  })

  test("all-email participants skip resolution and return input unchanged", async () => {
    const participants = { to: ["john@example.com", "jane@example.com"] }
    const result = await resolveNamesToEmails(
      participants,
      "user@example.com",
      "context",
      { userTimezone: "UTC" },
    )
    expect(searchVespa.mock.calls.length).toBe(0)
    expect(result).toEqual(participants)
  })

  test("no names returns the input unchanged without searching", async () => {
    const participants = {}
    const result = await resolveNamesToEmails(
      participants,
      "user@example.com",
      "context",
      { userTimezone: "UTC" },
    )
    expect(searchVespa.mock.calls.length).toBe(0)
    expect(result).toEqual(participants)
  })
})
