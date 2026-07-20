
import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"
import { ModelToProviderMap } from "@/ai/mappers"
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
describe("independent bug evidence", () => {
  test("GLM model config absent when commented out", () => { expect(getModelConfigurations()[Models.GLM_4_5]).toBeUndefined() })
  test("GLM provider routing absent when commented out", () => { expect(ModelToProviderMap[Models.GLM_4_5]).toBeUndefined() })
})
describe("unaffected business invariants", () => {
  test("stable non-vertex gpt-4o label preserved", () => { expect(getModelConfigurations()[Models.Gpt_4o]?.actualName).toBe("gpt-4o") })
  test("mapper stable provider routing unchanged", () => { expect(ModelToProviderMap[Models.Gpt_4o]).toBe(AIProviders.OpenAI) })
})
