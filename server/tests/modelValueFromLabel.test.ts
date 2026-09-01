import { describe, expect, test, mock } from "bun:test"

// Control which AI provider is active without touching real environment.
// openai configured => getActiveProvider() resolves to AIProviders.OpenAI.
const mockConfig: Record<string, unknown> = {
  OpenAIKey: "sk-test",
  LiteLLMApiKey: "",
  LiteLLMBaseUrl: "",
  AwsAccessKey: "",
  AwsSecretKey: "",
  OllamaModel: "",
  TogetherAIModel: "",
  TogetherApiKey: "",
  FireworksAIModel: "",
  FireworksApiKey: "",
  GeminiAIModel: "",
  GeminiApiKey: "",
  VertexAIModel: "",
  VertexProjectId: "",
  VertexRegion: "",
}

mock.module("@/config", () => ({ default: mockConfig }))

import { getModelValueFromLabel } from "@/ai/modelConfig"

describe("getModelValueFromLabel", () => {
  test("resolves an active-provider model label to its enum key", () => {
    // "GPT-4o" is the OpenAI provider's display label for the gpt-4o model.
    const resolved = getModelValueFromLabel("GPT-4o")
    expect(resolved).toBe("gpt-4o")
  })

  test("returns null for a label that belongs to a non-active provider", () => {
    // "Claude 3.5 Sonnet" is an AWS Bedrock label; OpenAI is active, so it
    // must not be treated as an OpenAI model.
    expect(getModelValueFromLabel("Claude 3.5 Sonnet")).toBeNull()
  })

  test("returns null for an unknown/unrecognized label", () => {
    // A label with no matching model configuration must not be echoed back.
    expect(getModelValueFromLabel("No Such Model Exists")).toBeNull()
  })
})
