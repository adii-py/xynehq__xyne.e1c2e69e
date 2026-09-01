import { describe, expect, test } from "bun:test"
import config from "@/config"
import {
  agentSearchAgentPrompt,
  agentSearchQueryPrompt,
} from "@/ai/agentPrompts"
import { searchQueryPrompt, synthesisContextPrompt } from "@/ai/prompts"

const sampleAgentData = {
  name: "Support Bot",
  description: "A support assistant",
  prompt: "Handle support queries",
  sources: [""],
}

describe("time-range query handling", () => {
  test("searchQueryPrompt no longer hard-codes a UTC format for time windows", () => {
    const prompt = searchQueryPrompt("demo user")
    // The LLM must no longer be told to format times as a literal UTC "Z"
    // timestamp; the format should instead come from configuration.
    expect(prompt).not.toContain("YYYY-MM-DDTHH:mm:ss.SSSZ")
    const format = config.llmTimeFormat
    expect(typeof format).toBe("string")
    expect((format as string).length).toBeGreaterThan(0)
    expect(prompt).toContain(format as string)
  })

  test("agent search prompts no longer hard-code a UTC format for start/end windows", () => {
    const queryPrompt = agentSearchQueryPrompt("demo user", sampleAgentData)
    const agentPrompt = agentSearchAgentPrompt("demo user", sampleAgentData)
    expect(queryPrompt).not.toContain("YYYY-MM-DDTHH:mm:ss.SSSZ")
    expect(agentPrompt).not.toContain("YYYY-MM-DDTHH:mm:ss.SSSZ")
    const format = config.llmTimeFormat
    expect(typeof format).toBe("string")
    expect(queryPrompt).toContain(format as string)
    expect(agentPrompt).toContain(format as string)
  })

  test("synthesisContextPrompt treats date-filtered context as already complete", () => {
    const prompt = synthesisContextPrompt(
      "user ctx",
      "any emails from last week?",
      "fragment 1\nfragment 2",
    )
    // For date-based queries the context is already filtered to the requested
    // range, so the model should not second-guess completeness from the date range.
    expect(prompt).toContain("already been filtered")
  })

  test("synthesisContextPrompt marks a single dated result as a complete state", () => {
    const prompt = synthesisContextPrompt(
      "user ctx",
      "what meetings do I have this afternoon?",
      "Meeting A at 2pm",
    )
    // A single relevant dated item should be enough to report a complete answer.
    expect(prompt).toContain("single relevant item")
    expect(prompt).toContain("Complete")
  })
})
