import {
  agentBaselineFilesContextPromptJson,
  agentQueryRewritePromptJson,
} from "@/ai/agentPrompts"
import { describe, expect, test } from "bun:test"

describe("adjacent prompt builders (regression)", () => {
  const userContext = "Name: Grace Hopper\nCompany: Compilers Inc\nTimezone: UTC"
  const agentData = { name: "Research", description: "Answers from files", prompt: "Be concise", sources: [] }

  test("multi-file baseline prompt still describes every data type and relevance", () => {
    const prompt = agentBaselineFilesContextPromptJson(userContext, "[0] note", agentData)
    expect(prompt).toContain("1. Files (documents, spreadsheets, etc.)")
    expect(prompt).toContain("4. Calendar events")
    expect(prompt).toContain("## User Context Format")
    expect(prompt).toContain("Relevance score")
  })

  test("query rewrite prompt still produces three alternative query style guidance", () => {
    const prompt = agentQueryRewritePromptJson(userContext, agentData)
    expect(prompt).toContain("rewrite search queries to find information in a workspace")
    expect(prompt).toContain("# Guidelines for Query Rewriting")
    expect(prompt).toContain("Create 3 alternative queries")
  })
})
