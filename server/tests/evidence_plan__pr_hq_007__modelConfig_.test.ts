import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("configuration reasoning flags on affected models", () => {
    const cfg = getModelConfigurations()
    const affected = ["gemini-3-flash-preview", "kimi-latest", "glm-private", "private-large", "glm-latest", "open-large", "deepseek", "minimaxai/minimax-2-5", "minimaxai/minimax-m2"]
    for (const modelKey of [Models.MINIMAX_2_5]) {
      const name = cfg[modelKey]?.actualName
      if (name && affected.includes(name)) expect(cfg[modelKey]?.reasoning).toBe(true)
    }
  })

  test("workflow reasoning-capable keys include affected", () => {
    const cfg = getModelConfigurations()
    const affected = ["gemini-3-flash-preview", "kimi-latest", "glm-private", "private-large", "glm-latest", "open-large", "deepseek", "minimaxai/minimax-2-5", "minimaxai/minimax-m2"]
    const keysWithReasoning = new Set(
      Object.entries(cfg).filter(([, v]) => v?.reasoning).map(([k]) => k),
    )
    for (const actualName of affected) {
      const key = Object.entries(cfg).find(([, v]) => v?.actualName === actualName)?.[0]
      expect(keysWithReasoning.has(key!)).toBe(true)
    }
  })

  test("affected reasoning model count", () => {
    const cfg = getModelConfigurations()
    const affected = ["gemini-3-flash-preview", "kimi-latest", "glm-private", "private-large", "glm-latest", "open-large", "deepseek", "minimaxai/minimax-2-5", "minimaxai/minimax-m2"]
    const n = Object.values(cfg).filter(
      (c) => c?.reasoning && affected.includes(c?.actualName ?? ''),
    ).length
    expect(n).toBe(affected.length)
  })

  test("model observables MINIMAX_2_5", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.MINIMAX_2_5]?.reasoning).toBe(true)
    expect(cfg[Models.MINIMAX_2_5]?.deepResearch).toBe(true)
  })

})

describe("unaffected business invariants", () => {
  test("unaffected models keep reasoning true", () => {
    const cfg = getModelConfigurations()
    const affected = ["gemini-3-flash-preview", "kimi-latest", "glm-private", "private-large", "glm-latest", "open-large", "deepseek", "minimaxai/minimax-2-5", "minimaxai/minimax-m2"]
    const stable = Object.values(cfg).filter(
      (c) => c?.reasoning === true && !affected.includes(c?.actualName ?? '')
    )
    expect(stable.length).toBeGreaterThan(2)
    expect(stable[0]?.reasoning).toBe(true)
  })

  test("unaffected model label names preserved", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.labelName).toContain('GPT')
  })

  test("unaffected provider field preserved", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.provider).toBe(AIProviders.OpenAI)
  })

})
