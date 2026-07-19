import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("configuration reasoning flags on affected models", () => {
    const cfg = getModelConfigurations()
    const affected = ["anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research", "o4-mini-deep-research", "gemini-2.0-flash-thinking-exp", "claude-sonnet-4@20250514"]
    for (const modelKey of [Models.Gpt_4o, Models.Claude_3_5_Sonnet]) {
      const name = cfg[modelKey]?.actualName
      if (name && affected.includes(name)) expect(cfg[modelKey]?.reasoning).toBe(true)
    }
  })

  test("workflow reasoning-capable keys include affected", () => {
    const cfg = getModelConfigurations()
    const affected = ["anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research", "o4-mini-deep-research", "gemini-2.0-flash-thinking-exp", "claude-sonnet-4@20250514"]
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
    const affected = ["anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research", "o4-mini-deep-research", "gemini-2.0-flash-thinking-exp", "claude-sonnet-4@20250514"]
    const n = Object.values(cfg).filter(
      (c) => c?.reasoning && affected.includes(c?.actualName ?? ''),
    ).length
    expect(n).toBe(affected.length)
  })

  test("affected model labelName preserved", () => {
    const cfg = getModelConfigurations()
    for (const actualName of ["anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research", "o4-mini-deep-research", "gemini-2.0-flash-thinking-exp", "claude-sonnet-4@20250514"]) {
      const entry = Object.values(cfg).find((c) => c?.actualName === actualName)
      expect(entry?.labelName?.length).toBeGreaterThan(2)
    }
  })

})

describe("unaffected business invariants", () => {
  test("unaffected models keep reasoning true", () => {
    const cfg = getModelConfigurations()
    const affected = ["anthropic.claude-3-5-sonnet-20240620-v1:0", "us.anthropic.claude-3-5-sonnet-20241022-v2:0", "us.anthropic.claude-3-7-sonnet-20250219-v1:0", "us.anthropic.claude-opus-4-20250514-v1:0", "us.anthropic.claude-sonnet-4-20250514-v1:0", "us.deepseek.r1-v1:0", "gpt-4o", "gpt-4o-mini", "o3-deep-research", "o4-mini-deep-research", "gemini-2.0-flash-thinking-exp", "claude-sonnet-4@20250514"]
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
