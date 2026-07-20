
import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"
import { ModelToProviderMap } from "@/ai/mappers"
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
describe("independent bug evidence", () => {
  test("model identity fields LiteLLM_Claude_Haiku_4_5", () => { expect(getModelConfigurations()[Models.LiteLLM_Claude_Haiku_4_5]?.actualName).toBe("vertex_ai/claude-haiku-4-5@20251001") })
  test("LiteLLM Sonnet 4_6 provider routing present", () => { expect(ModelToProviderMap[Models.LiteLLM_Claude_Sonnet_4_6]).toBe(AIProviders.LiteLLM) })
})
describe("unaffected business invariants", () => {
  test("stable non-vertex gpt-4o label preserved", () => { expect(getModelConfigurations()[Models.Gpt_4o]?.actualName).toBe("gpt-4o") })
  test("mapper stable provider routing unchanged", () => { expect(ModelToProviderMap[Models.Gpt_4o]).toBe(AIProviders.OpenAI) })
})
