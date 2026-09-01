import { describe, expect, test, mock } from "bun:test"

// Control which AI provider is active without touching real environment.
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

import {
  getActiveProvider,
  getModelConfiguration,
  getModelConfigurations,
} from "@/ai/modelConfig"
import { AIProviders } from "@/ai/types"

describe("model configuration resolution", () => {
  test("getActiveProvider detects the OpenAI provider from config", () => {
    expect(getActiveProvider()).toBe(AIProviders.OpenAI)
  })

  test("getModelConfiguration returns the config for a known model id", () => {
    const config = getModelConfiguration("gpt-4o")
    expect(config).not.toBeNull()
    expect(config?.labelName).toBe("GPT-4o")
    expect(config?.provider).toBe(AIProviders.OpenAI)
  })

  test("getModelConfigurations includes the OpenAI model definitions", () => {
    const all = getModelConfigurations()
    expect(all["gpt-4o"]).toBeDefined()
    expect(all["gpt-4o"].labelName).toBe("GPT-4o")
    expect(all["gpt-4o-mini"].provider).toBe(AIProviders.OpenAI)
  })
})
