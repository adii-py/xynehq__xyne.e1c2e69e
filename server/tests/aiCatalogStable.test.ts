import { AIProviders, Models } from "@/ai/types"
import { MODEL_CONFIGURATIONS } from "@/ai/modelConfig"
import { modelDetailsMap, ModelToProviderMap } from "@/ai/mappers"
import { getCostConfigForModel } from "@/ai/fetchModels"
import { describe, expect, test } from "bun:test"

describe("AI catalog stable siblings", () => {
  test("LiteLLM Claude Sonnet 4.6 remains a LiteLLM model with capabilities", () => {
    const config = MODEL_CONFIGURATIONS[Models.LiteLLM_Claude_Sonnet_4_6]
    expect(config.provider).toBe(AIProviders.LiteLLM)
    expect(config.reasoning).toBe(true)
    expect(config.websearch).toBe(true)
    expect(config.deepResearch).toBe(true)
  })

  test("GPT-4o keeps its display name and on-demand pricing", () => {
    const details = modelDetailsMap[Models.Gpt_4o]
    expect(details.name).toBe("GPT-4o")
    expect(details.cost.onDemand).toEqual({
      pricePerThousandInputTokens: 0.0025,
      pricePerThousandOutputTokens: 0.01,
    })
  })

  test("GPT-4o still routes to OpenAI", () => {
    expect(ModelToProviderMap[Models.Gpt_4o]).toBe(AIProviders.OpenAI)
  })

  test("cost lookup for GPT-4o resolves from the catalog", async () => {
    const cost = await getCostConfigForModel(Models.Gpt_4o)
    expect(cost).toEqual({
      pricePerThousandInputTokens: 0.0025,
      pricePerThousandOutputTokens: 0.01,
    })
  })
})
