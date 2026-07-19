import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("configuration reasoning flags on affected models", () => {
    const cfg = getModelConfigurations()
    const affected = ["anthropic.claude-3-5-haiku-20241022-v1:0", "anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research"]
    for (const actualName of affected) {
      const entry = Object.values(cfg).find((c) => c?.actualName === actualName)
      expect(entry?.reasoning).toBe(true)
    }
  })

  test("workflow reasoning-capable keys include affected", () => {
    const cfg = getModelConfigurations()
    const affected = ["anthropic.claude-3-5-haiku-20241022-v1:0", "anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research"]
    const keysWithReasoning = new Set(
      Object.entries(cfg).filter(([, v]) => v?.reasoning).map(([k]) => k),
    )
    for (const actualName of affected) {
      const key = Object.entries(cfg).find(([, v]) => v?.actualName === actualName)?.[0]
      expect(keysWithReasoning.has(key!)).toBe(true)
    }
  })

  test("hunk L9 reasoning reasoning", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.reasoning).toBe(true)
  })

  test("hunk L167 deepResearch", () => {
    const cfg = getModelConfigurations()
    expect(cfg[Models.Gpt_4o]?.deepResearch).toBe(true)
  })

})

describe("unaffected business invariants", () => {
  test("unaffected models keep reasoning true", () => {
    const cfg = getModelConfigurations()
    const affected = ["anthropic.claude-3-5-haiku-20241022-v1:0", "anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research"]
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
