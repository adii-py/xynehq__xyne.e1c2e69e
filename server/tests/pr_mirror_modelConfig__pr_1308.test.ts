import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("getModelConfigurations behavioral regression", () => {
  test("regression Config No Args", () => {
    const _cfg = getModelConfigurations()
    expect(_cfg).toBeDefined()
    expect(_cfg).toHaveProperty("nemotron")
  })

  test("regression Model Enum Nemotron", () => {
    const _cfg = getModelConfigurations("Models.NEMOTRON" as any)
    expect(_cfg).toBeDefined()
    expect(_cfg).toHaveProperty("nemotron")
  })

  test("regression Model Enum Vertex Gemini Exp 1206", () => {
    const _cfg = getModelConfigurations("Models.Vertex_Gemini_Exp_1206" as any)
    expect(_cfg).toBeDefined()
    expect(_cfg).toHaveProperty("nemotron")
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
