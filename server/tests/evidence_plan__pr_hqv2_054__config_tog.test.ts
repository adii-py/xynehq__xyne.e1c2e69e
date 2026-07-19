import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"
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
    for (const modelKey of [Models.Vertex_Claude_Opus_4_1, Models.Vertex_Gemini_3_Pro, Models.Vertex_Gemini_3_Flash, Models.Vertex_Gemini_2_5_Flash_Lite_Preview]) {
      expect(Object.keys(cfg)).toContain(String(modelKey))
    }
  })

  test("vertex deepResearch branch propagation", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Vertex_Claude_Opus_4_1, Models.Vertex_Gemini_3_Pro, Models.Vertex_Gemini_3_Flash, Models.Vertex_Gemini_2_5_Flash_Lite_Preview]) {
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

  test("vertex config observables Vertex_Gemini_2_5_Flash_Lite_Preview", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Vertex_Gemini_2_5_Flash_Lite_Preview]?.deepResearch).toBe(true)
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

  test("unaffected models keep reasoning true", () => {
    const cfg = getModelConfigurations()
    const affected = ["gpt-4o-mini", "o3-deep-research", "o4-mini-deep-research", "gemini-2.0-flash-thinking-exp", "claude-sonnet-4@20250514", "gemini-2.5-pro"]
    const stable = Object.values(cfg).filter(
      (c) => c?.reasoning === true && !affected.includes(c?.actualName ?? '')
    )
    expect(stable.length).toBeGreaterThan(2)
    expect(stable[0]?.reasoning).toBe(true)
  })

})
