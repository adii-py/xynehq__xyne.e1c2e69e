
import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"
import { Models, AIProviders } from "@/ai/types"
import { ModelToProviderMap } from "@/ai/mappers"
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
describe("independent bug evidence", () => {
  test("Vertex Claude 3_5 Sonnet config absent when commented", () => { expect(getModelConfigurations()[Models.Vertex_Claude_3_5_Sonnet]).toBeUndefined() })
  test("Vertex Claude 3_7 Sonnet routing absent when commented", () => { expect(ModelToProviderMap[Models.Vertex_Claude_3_7_Sonnet]).toBeUndefined() })
})
describe("unaffected business invariants", () => {
  test("stable non-vertex gpt-4o label preserved", () => { expect(getModelConfigurations()[Models.Gpt_4o]?.actualName).toBe("gpt-4o") })
  test("mapper stable provider routing unchanged", () => { expect(ModelToProviderMap[Models.Gpt_4o]).toBe(AIProviders.OpenAI) })
})
