import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"
import { getProviderTypeByModel } from "@/ai/provider/index"
import { isDeepResearchModel, modelDetailsMap } from "@/ai/mappers"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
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
    for (const modelKey of [Models.MINIMAX_2_5]) {
      if (cfg[modelKey]?.deepResearch) {
        expect(isDeepResearchModel(modelKey)).toBe(true)
      }
    }
  })

  test("configuration reasoning flags on affected models", () => {
    const cfg = getModelConfigurations()
    const affected = ["claude-opus-4-5", "vertex_ai/claude-haiku-4-5@20251001", "gemini-3-flash-preview", "kimi-latest", "glm-private", "private-large", "glm-latest", "open-large"]
    for (const modelKey of [Models.Llama_3_1_405B, Models.Llama_3_1_70B, Models.Llama_3_2_3B, Models.Llama_3_2_1B]) {
      const name = cfg[modelKey]?.actualName
      if (name && affected.includes(name)) expect(cfg[modelKey]?.reasoning).toBe(true)
    }
  })

  test("workflow reasoning-capable keys include affected", () => {
    const cfg = getModelConfigurations()
    const affected = ["claude-opus-4-5", "vertex_ai/claude-haiku-4-5@20251001", "gemini-3-flash-preview", "kimi-latest", "glm-private", "private-large", "glm-latest", "open-large"]
    const keysWithReasoning = new Set(
      Object.entries(cfg).filter(([, v]) => v?.reasoning).map(([k]) => k),
    )
    for (const actualName of affected) {
      const key = Object.entries(cfg).find(([, v]) => v?.actualName === actualName)?.[0]
      expect(keysWithReasoning.has(key!)).toBe(true)
    }
  })

  test("model observables MINIMAX_2_5", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.MINIMAX_2_5]?.deepResearch).toBe(true)
  })

})

describe("unaffected business invariants", () => {
  test("mapper stable provider routing unchanged", () => {
    expect(getProviderTypeByModel(Models.Gpt_4o)).toBe(AIProviders.OpenAI)
  })

  test("mapper modelDetailsMap cost stable for gpt-4o", () => {
    const cost = modelDetailsMap[Models.Gpt_4o]?.cost?.onDemand
    expect(cost?.pricePerThousandInputTokens).toBeGreaterThan(0)
    expect(cost?.pricePerThousandOutputTokens).toBeGreaterThan(0)
  })

  test("mapper stable routing matches config provider", () => {
    const cfg = getModelConfigurations()
    const routed = getProviderTypeByModel(Models.Gpt_4o)
    expect(cfg[Models.Gpt_4o]?.provider).toBe(routed)
  })

})
