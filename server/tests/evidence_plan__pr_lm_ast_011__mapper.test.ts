import { describe, expect, test } from "bun:test"
import { getProviderTypeByModel } from "@/ai/provider/index"
import { formatToolDescription, convertToAgentToolParameters, modifyToolParameter, removeToolParameter } from "@/api/chat/mapper"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("chat mapper omits params section when tool has none", () => {
    const tool = { name: "status", description: "Returns health" }
    expect(formatToolDescription(tool)).not.toContain("Params:")
  })

  test("chat mapper convert empty params returns empty map", () => {
    const tool = { name: "ping", description: "Ping", params: [] }
    expect(convertToAgentToolParameters(tool)).toEqual({})
  })

  test("chat mapper modifyToolParameter no-op without params", () => {
    const tool = { name: "ping", description: "Ping" }
    const out = modifyToolParameter(tool, "missing", { description: "x" })
    expect(out).toEqual(tool)
  })

})

describe("unaffected business invariants", () => {
  test("chat mapper formats tool with params unchanged", () => {
    const tool = {
      name: "search",
      description: "Search docs",
      params: [{ name: "q", description: "query", required: true }],
    }
    expect(formatToolDescription(tool)).toContain("Params:")
    expect(formatToolDescription(tool)).toContain("q (required)")
  })

  test("chat mapper removeToolParameter stable with params", () => {
    const tool = {
      name: "search",
      description: "Search",
      params: [{ name: "q", description: "query", required: true }],
    }
    const out = removeToolParameter(tool, "q")
    expect(out.params?.length ?? 0).toBe(0)
  })

  test("stable provider routing unchanged", () => {
    expect(getProviderTypeByModel(Models.Gpt_4o)).toBe(AIProviders.OpenAI)
  })

})
