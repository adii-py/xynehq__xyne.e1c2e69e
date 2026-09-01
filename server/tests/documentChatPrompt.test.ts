import { agentBaselineFileContextPromptJson } from "@/ai/agentPrompts"
import { describe, expect, test } from "bun:test"

describe("document chat system prompt", () => {
  const userContext = "Name: Ada Lovelace\nCompany: Analytical Engines\nTimezone: UTC"
  const retrievedContext = "[0] Q3 revenue grew 12%\n[1] Headcount increased to 420"

  test("is time-aware and embeds the current date", () => {
    const prompt = agentBaselineFileContextPromptJson(userContext, retrievedContext)
    // The document-chat prompt must ground answers in today's date so the model
    // can reason about the current year rather than guessing.
    expect(prompt).toContain(String(new Date().getFullYear()))
  })

  test("instructs a null answer when no context matches the query", () => {
    const prompt = agentBaselineFileContextPromptJson(userContext, retrievedContext)
    // The prompt must define the JSON contract on the no-match/error path:
    // return a literal null for the answer instead of explaining the gap.
    expect(prompt).toContain('"answer": null')
    expect(prompt).toContain('set "answer" to null')
  })

  test("describes the provided file context format and drops the old framing", () => {
    const prompt = agentBaselineFileContextPromptJson(userContext, retrievedContext)
    // The prompt tells the model what fields the single-file context contains,
    // including relevance scores used to weigh chunks.
    expect(prompt).toContain("Relevance scores")
    // The old wording that framed the file as an exclusive single source of truth is gone.
    expect(prompt).not.toContain("Single Source Only")
  })
})
