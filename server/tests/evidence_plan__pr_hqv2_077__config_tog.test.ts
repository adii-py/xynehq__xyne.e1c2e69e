import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"
import { isDeepResearchModel, modelDetailsMap } from "@/ai/mappers"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("vertex config observables Vertex_Claude_Opus_4_1", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Vertex_Claude_Opus_4_1]?.deepResearch).toBe(true)
  })

  test("vertex models registered in config keys", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Vertex_Claude_Opus_4_1, Models.Vertex_Gemini_3_Pro]) {
      expect(Object.keys(cfg)).toContain(String(modelKey))
    }
  })

  test("vertex deepResearch branch propagation", () => {
    const cfg = getModelConfigurations()
    for (const modelKey of [Models.Vertex_Claude_Opus_4_1, Models.Vertex_Gemini_3_Pro]) {
      if (cfg[modelKey]?.deepResearch) {
        expect(isDeepResearchModel(modelKey)).toBe(true)
      }
    }
  })

  test("hunk L188 deepResearch", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.deepResearch).toBe(true)
  })

  test("observable o4_Mini_Deep_Research reasoning", () => {
    const cfg = getModelConfigurations()
    const entry = cfg[Models.o4_Mini_Deep_Research]
    expect(entry?.reasoning).toBe(true)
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
    const affected = ["anthropic.claude-3-5-haiku-20241022-v1:0", "anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research", "o4-mini-deep-research"]
    const stable = Object.values(cfg).filter(
      (c) => c?.reasoning === true && !affected.includes(c?.actualName ?? '')
    )
    expect(stable.length).toBeGreaterThan(2)
    expect(stable[0]?.reasoning).toBe(true)
  })

})
