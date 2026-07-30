import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("getModelConfigurations behavioral regression", () => {
  test("regression Config No Args", () => {
    const _cfg = getModelConfigurations()
    expect(_cfg).toBeDefined()
    expect(_cfg).toHaveProperty("vertex_ai/claude-haiku-4-5@20251001")
  })

  test("regression Model Enum Litellm Claude Haiku 4 5", () => {
    const _cfg = getModelConfigurations("Models.LiteLLM_Claude_Haiku_4_5" as any)
    expect(_cfg).toBeDefined()
    expect(_cfg).toHaveProperty("vertex_ai/claude-haiku-4-5@20251001")
  })

  test("regression Model Enum Litellm Gemini 3 Pro", () => {
    const _cfg = getModelConfigurations("Models.LiteLLM_Gemini_3_Pro" as any)
    expect(_cfg).toBeDefined()
    expect(_cfg).toHaveProperty("vertex_ai/claude-haiku-4-5@20251001")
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
