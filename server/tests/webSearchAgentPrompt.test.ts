import { webSearchQuestion } from "@/ai/provider"
import { webSearchSystemPrompt } from "@/ai/prompts"
import { describe, expect, test } from "bun:test"

function runWebSearch(
  agentPrompt?: string,
): { systemPrompt: string | undefined; error: unknown } {
  const params: {
    modelId?: string
    webSearch?: boolean
    systemPrompt?: string
    agentPrompt?: string
  } = { agentPrompt }
  try {
    webSearchQuestion(
      "What is the latest update?",
      "user@example.com",
      params,
    )
    return { systemPrompt: params.systemPrompt, error: undefined }
  } catch (e) {
    return { systemPrompt: params.systemPrompt, error: e }
  }
}

describe("web search respects agent prompts", () => {
  test("web search system prompt instructs the model to follow the agent's domain guidelines during web search", () => {
    const agentPrompt = JSON.stringify({
      name: "Research Agent",
      description: "Focused research assistant",
      prompt: "Always cite your sources and keep answers factual.",
      sources: [],
      appIntegrations: [],
    })
    const { systemPrompt } = runWebSearch(agentPrompt)
    expect(systemPrompt).toBeDefined()
    expect(systemPrompt).toContain(
      "strictly follow the agent's specific guidelines",
    )
  })

  test("web search system prompt embeds a plain agent record (no integrations) into an Agent Instructions section", () => {
    // Matches a stored agent record, which carries name/description/prompt but no
    // appIntegrations or sources field.
    const agentPrompt = JSON.stringify({
      name: "Onboarding Agent",
      description: "Walks new users through setup",
      prompt: "Ask the user which product they need help with.",
    })
    const { systemPrompt } = runWebSearch(agentPrompt)
    expect(systemPrompt).toBeDefined()
    expect(systemPrompt).toContain("Agent Instructions")
    expect(systemPrompt).toContain("Name: Onboarding Agent")
    expect(systemPrompt).toContain(
      "Ask the user which product they need help with.",
    )
  })

  test("webSearchSystemPrompt renders an Agent Instructions section carrying the agent name, description, and prompt", () => {
    const prompt = webSearchSystemPrompt("user@example.com", {
      name: "Support Agent",
      description: "Handles product support",
      prompt: "Always be polite and concise.",
      sources: [],
    })
    expect(prompt).toContain("Agent Instructions")
    expect(prompt).toContain("Support Agent")
    expect(prompt).toContain("Handles product support")
    expect(prompt).toContain("Always be polite and concise.")
  })
})
