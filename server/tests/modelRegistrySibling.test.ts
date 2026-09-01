import { describe, expect, test } from "bun:test"
import { modelDetailsMap, ModelToProviderMap } from "@/ai/mappers"
import { Models, AIProviders } from "@/ai/types"

describe("existing model registry behavior", () => {
  test("keeps Claude 3.5 Sonnet v2 registered with its bedrock id", () => {
    expect(Models.Claude_3_5_SonnetV2).toBe(
      "us.anthropic.claude-3-5-sonnet-20241022-v2:0",
    )
  })

  test("keeps Claude 3.5 Sonnet v2 details stable", () => {
    const details = modelDetailsMap[Models.Claude_3_5_SonnetV2]
    expect(details).toBeDefined()
    expect(details.name).toBe("Claude 3.5 Sonnet v2")
    expect(details.cost.onDemand.pricePerThousandInputTokens).toBe(0.003)
    expect(details.cost.onDemand.pricePerThousandOutputTokens).toBe(0.015)
    expect(details.cost.batch!.pricePerThousandInputTokens).toBe(0.0015)
    expect(details.cost.batch!.pricePerThousandOutputTokens).toBe(0.0075)
  })

  test("keeps Claude 3.5 Sonnet v2 routed to AwsBedrock", () => {
    expect(ModelToProviderMap[Models.Claude_3_5_SonnetV2]).toBe(
      AIProviders.AwsBedrock,
    )
  })

  test("keeps GPT-4o routed to the OpenAI provider", () => {
    expect(ModelToProviderMap[Models.Gpt_4o]).toBe(AIProviders.OpenAI)
  })

  test("keeps Claude 3.5 Haiku as the default fast model when AWS is configured", async () => {
    process.env["AWS_ACCESS_KEY"] = "test-access"
    process.env["AWS_SECRET_KEY"] = "test-secret"
    const config = (await import("@/config")).default
    expect(config.defaultFastModel).toBe(Models.Claude_3_5_Haiku)
  })
})
