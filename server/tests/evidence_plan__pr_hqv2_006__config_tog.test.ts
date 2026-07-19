import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("configuration reasoning flags on affected models", () => {
    const cfg = getModelConfigurations()
    const affected = ["anthropic.claude-3-5-haiku-20241022-v1:0", "anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0"]
    for (const modelKey of [Models.Claude_Sonnet_4]) {
      const name = cfg[modelKey]?.actualName
      if (name && affected.includes(name)) expect(cfg[modelKey]?.reasoning).toBe(true)
    }
  })

  test("workflow reasoning-capable keys include affected", () => {
    const cfg = getModelConfigurations()
    const affected = ["anthropic.claude-3-5-haiku-20241022-v1:0", "anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0"]
    const keysWithReasoning = new Set(
      Object.entries(cfg).filter(([, v]) => v?.reasoning).map(([k]) => k),
    )
    for (const actualName of affected) {
      const key = Object.entries(cfg).find(([, v]) => v?.actualName === actualName)?.[0]
      expect(keysWithReasoning.has(key!)).toBe(true)
    }
  })

  test("hunk L36 deepResearch", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.deepResearch).toBe(true)
  })

  test("model observables Claude_Sonnet_4", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Claude_Sonnet_4]?.reasoning).toBe(true)
    expect(cfg[Models.Claude_Sonnet_4]?.deepResearch).toBe(true)
  })

})

describe("unaffected business invariants", () => {
  test("unaffected models keep reasoning true", () => {
    const cfg = getModelConfigurations()
    const affected = ["anthropic.claude-3-5-haiku-20241022-v1:0", "anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0"]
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
