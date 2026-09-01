import { describe, expect, test } from "bun:test"
import {
  getModelConfiguration,
  getModelConfigurations,
  getActualNameFromEnum,
} from "@/ai/modelConfig"
import { AIProviders, Models } from "@/ai/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("model configuration catalog stability", () => {
  test("getModelConfiguration returns the full config for a known model", () => {
    const config = getModelConfiguration(Models.Claude_3_5_Haiku)
    expect(config).not.toBeNull()
    expect(config?.provider).toBe(AIProviders.AwsBedrock)
    expect(typeof config?.actualName).toBe("string")
    expect(config?.actualName.length).toBeGreaterThan(0)
    expect(typeof config?.labelName).toBe("string")
  })

  test("getModelConfiguration returns null for an unknown model id", () => {
    expect(getModelConfiguration("not-a-real-model")).toBeNull()
  })

  test("getModelConfigurations exposes all built-in model entries", () => {
    const configs = getModelConfigurations()
    // Spot-check a few representative built-in models are present
    expect(configs[Models.Claude_3_5_Haiku]).toBeDefined()
    expect(configs[Models.Claude_3_7_Sonnet]).toBeDefined()
    expect(configs[Models.Llama_3_1_70B]).toBeDefined()
    expect(configs[Models.Claude_Opus_4]).toBeDefined()
  })

  test("getActualNameFromEnum resolves a model to its provider actual name", () => {
    const name = getActualNameFromEnum(Models.Claude_3_5_Haiku)
    expect(name).toContain("claude-3-5-haiku")
  })

  test("getActualNameFromEnum returns null for an unknown model", () => {
    expect(getActualNameFromEnum("completely-unknown-mdl")).toBeNull()
  })
})
