import { describe, expect, test, mock, beforeEach } from "bun:test"

// -- Mocks -------------------------------------------------------------------
// searchVespa is imported by chat.ts from @/search/vespa. We provide every
// export chat.ts pulls from that module so the import resolves, and control the
// actual search result per-test.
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

// extractEmailsFromContext is imported by chat.ts from @/ai/provider.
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

const EMAIL_CHILD = {
  fields: {
    timestamp: 1700000000000,
    subject: "Re: hello",
    from: "sender@example.com",
    to: "resolved@example.com",
    cc: "",
    bcc: "",
  },
}

describe("resolveNamesToEmails behavior", () => {
  beforeEach(() => {
    searchVespa.mockClear()
    extractEmailsFromContext.mockClear()
  })

  test("mixed email+name participants are resolved through search", async () => {
    // One address is already a valid email, the other is a display name. The
    // fix must NOT short-circuit here; it runs the search and returns the
    // emails extracted by the LLM. The buggy code treated any valid email as a
    // signal to skip and returned the input unchanged.
    const participants = {
      to: ["john@example.com", "Jane Doe"],
    }

    searchVespa.mockImplementation(() => ({
      root: { children: [EMAIL_CHILD] },
    }))
    extractEmailsFromContext.mockImplementation(() => ({
      emails: [{ to: ["resolved@example.com"] }],
    }))

    const result = await resolveNamesToEmails(
      participants,
      "user@example.com",
      "context",
      { userTimezone: "UTC" },
    )

    expect(searchVespa.mock.calls.length).toBe(1)
    expect(extractEmailsFromContext.mock.calls.length).toBe(1)
    expect(result).toEqual([{ to: ["resolved@example.com"] }])
  })

  test("mixed participants with no search hits return the input unchanged", async () => {
    // Edge path: Vespa returns no results. For mixed email+name input the
    // resolution must still be attempted (not skipped) and, finding nothing,
    // fall back to the original participants. The buggy code skipped the search
    // entirely for mixed input.
    const participants = {
      from: ["sender@example.com"],
      to: ["Jane Doe"],
    }

    searchVespa.mockImplementation(() => ({ root: { children: [] } }))

    const result = await resolveNamesToEmails(
      participants,
      "user@example.com",
      "context",
      { userTimezone: "UTC" },
    )

    expect(searchVespa.mock.calls.length).toBe(1)
    expect(extractEmailsFromContext.mock.calls.length).toBe(0)
    expect(result).toEqual(participants)
  })

  test("name-only participants produce a space-joined query with alpha 0.5", async () => {
    // When there are no email addresses at all, the search still runs. The fix
    // joins the names with a single space (the buggy code used a comma) and
    // passes alpha 0.5 (the buggy code passed 0.8).
    const participants = {
      to: ["Alice Smith", "Bob Jones"],
    }

    searchVespa.mockImplementation(() => ({ root: { children: [] } }))

    await resolveNamesToEmails(participants, "user@example.com", "context", {
      userTimezone: "UTC",
    })

    expect(searchVespa.mock.calls.length).toBe(1)
    const [query, , , , options] = searchVespa.mock.calls[0] as [
      unknown,
      unknown,
      unknown,
      unknown,
      Record<string, unknown>,
    ]
    expect(query).toBe("Alice Smith Bob Jones")
    expect(options.alpha).toBe(0.5)
  })
})
