import { describe, expect, test } from "bun:test"
import { modelDetailsMap, ModelToProviderMap } from "@/ai/mappers"
import { Models, AIProviders } from "@/ai/types"

describe("Claude 3.7 Sonnet bedrock model", () => {
  test("registers Claude 3.7 Sonnet in the Models enum with its bedrock id", () => {
    expect(Models.Claude_3_7_Sonnet).toBe(
      "us.anthropic.claude-3-7-sonnet-20250219-v1:0",
    )
  })

  test("exposes Claude 3.7 Sonnet details with name and on-demand pricing", () => {
    const details = modelDetailsMap[Models.Claude_3_7_Sonnet]
    expect(details).toBeDefined()
    expect(details.name).toBe("Claude 3.7 Sonnet")
    expect(details.cost.onDemand.pricePerThousandInputTokens).toBe(0.003)
    expect(details.cost.onDemand.pricePerThousandOutputTokens).toBe(0.015)
  })

  test("defines batch pricing for Claude 3.7 Sonnet", () => {
    const details = modelDetailsMap[Models.Claude_3_7_Sonnet]
    expect(details).toBeDefined()
    expect(details.cost.batch).toBeDefined()
    expect(details.cost.batch!.pricePerThousandInputTokens).toBe(0)
    expect(details.cost.batch!.pricePerThousandOutputTokens).toBe(0)
  })

  test("routes Claude 3.7 Sonnet to the AwsBedrock provider", () => {
    expect(ModelToProviderMap[Models.Claude_3_7_Sonnet]).toBe(
      AIProviders.AwsBedrock,
    )
  })

  test("can look up Claude 3.7 Sonnet details by its raw bedrock id", () => {
    const details = modelDetailsMap["us.anthropic.claude-3-7-sonnet-20250219-v1:0"]
    expect(details).toBeDefined()
    expect(details.name).toBe("Claude 3.7 Sonnet")
  })

  test("sets Claude 3.7 Sonnet as the default best model when AWS is configured", async () => {
    process.env["AWS_ACCESS_KEY"] = "test-access"
    process.env["AWS_SECRET_KEY"] = "test-secret"
    const config = (await import("@/config")).default
    expect(config.defaultBestModel).toBe(Models.Claude_3_7_Sonnet)
  })
})
