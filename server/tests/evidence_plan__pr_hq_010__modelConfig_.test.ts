import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"
import { getProviderTypeByModel } from "@/ai/provider/index"
import { isDeepResearchModel, modelDetailsMap } from "@/ai/mappers"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("vertex config observables Vertex_Claude_Opus_4_1", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Vertex_Claude_Opus_4_1]?.reasoning).toBe(true)
    expect(cfg[Models.Vertex_Claude_Opus_4_1]?.deepResearch).toBe(true)
  })

  test("vertex models registered in config keys", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Vertex_Claude_Opus_4_1, Models.Vertex_Gemini_3_Pro, Models.Vertex_Gemini_3_Flash]) {
      expect(Object.keys(cfg)).toContain(String(modelKey))
    }
  })

  test("mapper cross-module config provider matches routing", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Llama_3_1_405B, Models.Llama_3_1_70B, Models.Llama_3_2_3B, Models.Llama_3_2_1B]) {
      const routed = getProviderTypeByModel(modelKey)
      if (cfg[modelKey]?.provider && routed) {
        expect(cfg[modelKey]?.provider).toBe(routed)
      }
    }
  })

  test("mapper deepResearch branch matches config", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Gemini_2_0_Flash_Thinking, Models.Vertex_Claude_Opus_4_1, Models.Vertex_Gemini_3_Pro]) {
      if (cfg[modelKey]?.deepResearch) {
        expect(isDeepResearchModel(modelKey)).toBe(true)
      }
    }
  })

  test("vertex config observables Vertex_Gemini_3_Pro", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Vertex_Gemini_3_Pro]?.deepResearch).toBe(true)
  })

  test("vertex config observables Vertex_Gemini_3_Flash", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Vertex_Gemini_3_Flash]?.deepResearch).toBe(true)
  })

})

describe("unaffected business invariants", () => {
  test("stable non-vertex gpt-4o label preserved", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.labelName).toContain('GPT')
  })

  test("unaffected non-vertex reasoning models stable", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.reasoning).toBe(true)
    expect(cfg[Models.Claude_3_5_Sonnet]?.reasoning).toBe(true)
  })

  test("mapper stable provider routing unchanged", () => {
    expect(getProviderTypeByModel(Models.Gpt_4o)).toBe(AIProviders.OpenAI)
  })

})
