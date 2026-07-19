
import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models } from "@/ai/types"
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
describe("independent bug evidence", () => {
  test("LiteLLM Claude Sonnet 4_6 reasoning enabled", () => { expect(getModelConfigurations()[Models.LiteLLM_Claude_Sonnet_4_6]?.reasoning).toBe(true) })
  test("LiteLLM Claude Opus 4_6 reasoning enabled", () => { expect(getModelConfigurations()[Models.LiteLLM_Claude_Opus_4_6]?.reasoning).toBe(true) })
})
describe("unaffected business invariants", () => {
  test("unaffected model label names preserved", () => { expect(getModelConfigurations()[Models.Gpt_4o]?.actualName).toBe("gpt-4o") })
  test("unaffected provider field preserved", () => { expect(getModelConfigurations()[Models.Gpt_4o]?.provider).toBeTruthy() })
})
