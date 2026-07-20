
import { describe, expect, test } from "bun:test"
import { readFileSync } from "fs"
import { modelDetailsMap, ModelToProviderMap } from "@/ai/mappers"
import { Models, AIProviders } from "@/ai/types"
import { getModelConfigurations } from "@/ai/modelConfig"
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
describe("independent bug evidence", () => {
  test("mapper modelDetailsMap cost NEMOTRON", () => {
    const entry = Object.entries(modelDetailsMap).find(([_, v]) => (v?.name || "").toLowerCase().includes("nemotron"))
    expect(entry?.[1]?.cost?.onDemand?.pricePerThousandInputTokens).toBe(0.0006)
  })
  test("fetchModels module-level modelAllowlist declared", () => {
    const src = readFileSync("server/ai/fetchModels.ts", "utf8")
    expect(src).toMatch(/const modelAllowlist = \{[\s\S]*LiteLLM_Claude_Sonnet_4_6/)
  })
})
describe("unaffected business invariants", () => {
  test("stable non-vertex gpt-4o label preserved", () => { expect(getModelConfigurations()[Models.Gpt_4o]?.actualName).toBe("gpt-4o") })
  test("mapper stable provider routing unchanged", () => { expect(ModelToProviderMap[Models.Gpt_4o]).toBe(AIProviders.OpenAI) })
})
