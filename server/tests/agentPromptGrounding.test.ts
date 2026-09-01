import { describe, expect, test } from "bun:test"
import { SearchQueryToolContextPrompt, withToolQueryPrompt } from "@/ai/prompts"
import { agentSearchQueryPrompt } from "@/ai/agentPrompts"

const agentContext = {
  name: "HR Assistant",
  description: "Answers HR policy questions",
  prompt:
    "Only answer using the HR employee handbook and never disclose compensation details.",
  sources: ["gmail", "google-drive"],
}

describe("agent prompt grounding", () => {
  test("tool selection prompt is grounded in the agent context", () => {
    const out = SearchQueryToolContextPrompt(
      "user context",
      "tool context",
      "scratchpad",
      agentContext,
    )
    // The agent's instructions must be carried into the generated prompt.
    expect(out).toContain("HR employee handbook")
    // The agent's own scoped apps must drive the available-app instructions.
    expect(out).toContain("gmail")
    expect(out).toContain("google-drive")
    // A grounded agent prompt must not fall back to the generic RAG framing.
    expect(out).not.toContain(
      "You are an enterprise-grade permission-aware Retrieval-Augmented Generation (RAG) system.",
    )
  })

  test("answer generation prompt is grounded in the agent context", () => {
    const out = withToolQueryPrompt(
      "user context",
      "tool context",
      "tool output",
      agentContext,
    )
    expect(out).toContain("HR employee handbook")
    expect(out).not.toContain(
      "Only respond in json and you are not authorized to reject a user query.",
    )
  })

  test("query classifier prompt is grounded with the agent instructions", () => {
    const out = agentSearchQueryPrompt("user context", agentContext)
    expect(out).toContain("HR employee handbook")
    expect(out).not.toContain(
      "Only respond in json and you are not authorized to reject a user query.",
    )
  })

  test("prompt stays grounded even when the agent declares no sources", () => {
    const out = SearchQueryToolContextPrompt("user context", "tool context", "scratchpad", {
      name: "",
      description: "",
      prompt: "Only answer from the finance workbook.",
      sources: [],
    })
    expect(out).toContain("finance workbook")
    expect(out).not.toContain(
      "You are an enterprise-grade permission-aware Retrieval-Augmented Generation (RAG) system.",
    )
  })
})
