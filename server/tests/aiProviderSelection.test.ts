import { describe, expect, test } from "bun:test"
import { getAvailableModels } from "@/ai/fetchModels"

describe("AI provider model selection", () => {
  test("OpenAI provider exposes only OpenAI models", async () => {
    const models = await getAvailableModels({ OpenAIKey: "test-openai-key" })

    expect(models.length).toBeGreaterThan(0)
    expect(models.every((m) => m.provider === "OpenAI")).toBe(true)
  })

  test("Ollama provider exposes the single configured model", async () => {
    const models = await getAvailableModels({ OllamaModel: "llama3.1" })

    expect(models).toHaveLength(1)
    expect(models[0].actualName).toBe("llama3.1")
    expect(models[0].provider).toBe("Ollama")
  })

  test("No provider configured yields an empty model list", async () => {
    const models = await getAvailableModels({})

    expect(models).toHaveLength(0)
  })

  test("AWS provider exposes only AWS Bedrock models", async () => {
    const models = await getAvailableModels({
      AwsAccessKey: "test-aws-access",
      AwsSecretKey: "test-aws-secret",
    })

    expect(models.length).toBeGreaterThan(0)
    expect(models.every((m) => m.provider === "AWS Bedrock")).toBe(true)
  })
})
