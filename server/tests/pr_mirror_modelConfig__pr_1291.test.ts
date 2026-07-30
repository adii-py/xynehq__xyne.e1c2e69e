import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("getModelConfigurations behavioral regression", () => {
  test("regression Config No Args", () => {
    const _cfg = getModelConfigurations()
    expect(_cfg).toBeDefined()
    expect(_cfg["kimi-latest"]).toEqual({"actualName": "kimi-latest", "labelName": "KIMI Latest", "provider": "lite-llm", "reasoning": true, "websearch": false, "deepResearch": false, "description": "The latest version of Kimi, a general-purpose AI model."})
  })

  test("regression Normal", () => {
    const _cfg = getModelConfigurations()
    expect(_cfg).toBeDefined()
    expect(_cfg["kimi-latest"]).toEqual({"actualName": "kimi-latest", "labelName": "KIMI Latest", "provider": "lite-llm", "reasoning": true, "websearch": false, "deepResearch": false, "description": "The latest version of Kimi, a general-purpose AI model."})
  })

  test("regression Branch False", () => {
    const _cfg = getModelConfigurations(false as any)
    expect(_cfg).toBeDefined()
    expect(_cfg["kimi-latest"]).toEqual({"actualName": "kimi-latest", "labelName": "KIMI Latest", "provider": "lite-llm", "reasoning": true, "websearch": false, "deepResearch": false, "description": "The latest version of Kimi, a general-purpose AI model."})
  })

})

describe("getModelConfigurations structural integrity", () => {
  test("invariant returns defined", () => {
    expect(getModelConfigurations()).toBeDefined()
  })

  test("invariant stable type", () => {
    expect(typeof getModelConfigurations()).toBe("object")
  })

  test("invariant repeat call", () => {
    expect(getModelConfigurations()).toEqual(getModelConfigurations())
  })

  test("invariant not null", () => {
    expect(getModelConfigurations()).not.toBeNull()
  })

  test("invariant callable", () => {
    expect(() => getModelConfigurations()).not.toThrow()
  })

})
