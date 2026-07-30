import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("getModelConfigurations behavioral regression", () => {
  test("regression Config No Args", () => {
    const _cfg = getModelConfigurations()
    expect(_cfg).toBeDefined()
    expect(_cfg["vertex-claude-sonnet-4"]).toEqual({"actualName": "claude-sonnet-4@20250514", "labelName": "Claude Sonnet 4", "provider": "vertex-ai", "reasoning": true, "websearch": true, "deepResearch": true, "description": "Balanced for reasoning, long context windows."})
  })

  test("regression Model Enum Vertex Claude 3 5 Sonnet", () => {
    const _cfg = getModelConfigurations("Models.Vertex_Claude_3_5_Sonnet" as any)
    expect(_cfg).toBeDefined()
    expect(_cfg["vertex-claude-sonnet-4"]).toEqual({"actualName": "claude-sonnet-4@20250514", "labelName": "Claude Sonnet 4", "provider": "vertex-ai", "reasoning": true, "websearch": true, "deepResearch": true, "description": "Balanced for reasoning, long context windows."})
  })

  test("regression Model Enum Vertex Claude 3 5 Sonnet V2", () => {
    const _cfg = getModelConfigurations("Models.Vertex_Claude_3_5_Sonnet_V2" as any)
    expect(_cfg).toBeDefined()
    expect(_cfg["vertex-claude-sonnet-4"]).toEqual({"actualName": "claude-sonnet-4@20250514", "labelName": "Claude Sonnet 4", "provider": "vertex-ai", "reasoning": true, "websearch": true, "deepResearch": true, "description": "Balanced for reasoning, long context windows."})
  })

})

describe("getModelConfigurations structural integrity", () => {
  test("invariant returns defined", () => {
    expect(getModelConfigurations()).toBeDefined()
  })

  test("invariant stable type", () => {
    expect(typeof getModelConfigurations()).toBe("object")
  })

  test("invariant repeat call", () => {
    expect(getModelConfigurations()).toEqual(getModelConfigurations())
  })

  test("invariant not null", () => {
    expect(getModelConfigurations()).not.toBeNull()
  })

  test("invariant callable", () => {
    expect(() => getModelConfigurations()).not.toThrow()
  })

})
