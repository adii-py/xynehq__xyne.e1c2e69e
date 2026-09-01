import { AIProviders, Models } from "@/ai/types"
import { MODEL_CONFIGURATIONS } from "@/ai/modelConfig"
import { modelDetailsMap, ModelToProviderMap } from "@/ai/mappers"
import { getCostConfigForModel } from "@/ai/fetchModels"
import { describe, expect, test } from "bun:test"

describe("AI catalog consistency - Bedrock Claude generation", () => {
  test("Claude Opus 4 routes back to AWS Bedrock", () => {
    expect(ModelToProviderMap[Models.Claude_Opus_4]).toBe(
      AIProviders.AwsBedrock,
    )
  })

  test("Claude Sonnet 4 routes back to AWS Bedrock", () => {
    expect(ModelToProviderMap[Models.Claude_Sonnet_4]).toBe(
      AIProviders.AwsBedrock,
    )
  })

  test("Claude Opus 4 keeps its on-demand pricing metadata", () => {
    const details = modelDetailsMap[Models.Claude_Opus_4]
    expect(details.name).toBe("Claude Opus 4")
    expect(details.cost.onDemand).toEqual({
      pricePerThousandInputTokens: 0.015,
      pricePerThousandOutputTokens: 0.075,
    })
  })

  test("Claude Sonnet 4 keeps its on-demand pricing metadata", () => {
    const details = modelDetailsMap[Models.Claude_Sonnet_4]
    expect(details.name).toBe("Claude Sonnet 4")
    expect(details.cost.onDemand).toEqual({
      pricePerThousandInputTokens: 0.003,
      pricePerThousandOutputTokens: 0.015,
    })
  })

  test("cost lookup for Claude Opus 4 resolves from the catalog", async () => {
    const cost = await getCostConfigForModel(Models.Claude_Opus_4)
    expect(cost).toEqual({
      pricePerThousandInputTokens: 0.015,
      pricePerThousandOutputTokens: 0.075,
    })
  })
})

describe("AI catalog consistency - LiteLLM Claude variants", () => {
  test("LiteLLM Claude Opus 4.6 is a selectable LiteLLM model with capabilities", () => {
    const config = MODEL_CONFIGURATIONS[Models.LiteLLM_Claude_Opus_4_6]
    expect(config.provider).toBe(AIProviders.LiteLLM)
    expect(config.reasoning).toBe(true)
    expect(config.websearch).toBe(true)
    expect(config.deepResearch).toBe(true)
  })

  test("LiteLLM Claude Haiku 4.5 is a selectable LiteLLM model with reasoning/web but no deep research", () => {
    const config = MODEL_CONFIGURATIONS[Models.LiteLLM_Claude_Haiku_4_5]
    expect(config.provider).toBe(AIProviders.LiteLLM)
    expect(config.reasoning).toBe(true)
    expect(config.websearch).toBe(true)
    // Edge case: Haiku intentionally keeps deep research disabled.
    expect(config.deepResearch).toBe(false)
  })
})
