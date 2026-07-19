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

  test("hunk L218 Models.o4_Mini_Deep_Research:reasoning reasoning", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.o4_Mini_Deep_Research]?.reasoning).toBe(true)
  })

  test("observable Gemini_2_0_Flash_Thinking deepResearch", () => {
    const cfg = getModelConfigurations()
    const entry = cfg[Models.Gemini_2_0_Flash_Thinking]
    expect(entry?.deepResearch).toBe(true)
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
    const affected = ["us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research", "o4-mini-deep-research", "gemini-2.0-flash-thinking-exp", "claude-sonnet-4@20250514"]
    const stable = Object.values(cfg).filter(
      (c) => c?.reasoning === true && !affected.includes(c?.actualName ?? '')
    )
    expect(stable.length).toBeGreaterThan(2)
    expect(stable[0]?.reasoning).toBe(true)
  })

})
