import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("removed model LiteLLM_Claude_Haiku_4_5 present in config", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.LiteLLM_Claude_Haiku_4_5]).toBeTruthy()
    expect(cfg[Models.LiteLLM_Claude_Haiku_4_5]?.actualName).toBe("vertex_ai/claude-haiku-4-5@20251001")
    expect(cfg[Models.LiteLLM_Claude_Haiku_4_5]?.reasoning).toBe(true)
    expect(typeof cfg[mk]?.deepResearch).toBe('boolean')
  })

  test("config keys include LiteLLM_Claude_Haiku_4_5", () => {
    const cfg = getModelConfigurations()
    expect(Object.keys(cfg)).toContain(String(Models.LiteLLM_Claude_Haiku_4_5))
  })

  test("model identity fields LiteLLM_Claude_Haiku_4_5", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.LiteLLM_Claude_Haiku_4_5]?.actualName?.length).toBeGreaterThan(3)
    expect(String(cfg[Models.LiteLLM_Claude_Haiku_4_5]?.labelName ?? '').length).toBeGreaterThan(2)
  })

})

describe("unaffected business invariants", () => {
  test("unaffected model label names preserved", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.labelName).toContain('GPT')
  })

  test("unaffected provider field preserved", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.provider).toBe(AIProviders.OpenAI)
  })

})
