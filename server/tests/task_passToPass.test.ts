import { describe, expect, test } from "bun:test"
import { getAvailableModels, getCostConfigForModel } from "@/ai/fetchModels"

describe("getAvailableModels stable provider behavior", () => {
  test("returns a single Ollama model when only Ollama is configured", async () => {
    const models = await getAvailableModels({ OllamaModel: "llama3" })
    expect(models).toHaveLength(1)
    expect(models[0]).toMatchObject({
      actualName: "llama3",
      labelName: "llama3",
      provider: "Ollama",
      reasoning: false,
      websearch: true,
    })
  })

  test("surfaces OpenAI-provider models when an OpenAI key is configured", async () => {
    const models = await getAvailableModels({ OpenAIKey: "sk-test" })
    expect(models.length).toBeGreaterThan(0)
    for (const model of models) {
      expect(model.provider).toBe("OpenAI")
    }
  })

  test("resolves static cost config for known LiteLLM models via the catalog fallback", async () => {
    const openLarge = await getCostConfigForModel("open-large")
    expect(openLarge.pricePerThousandInputTokens).toBeGreaterThan(0)
    expect(openLarge.pricePerThousandOutputTokens).toBeGreaterThan(0)

    const openFast = await getCostConfigForModel("open-fast")
    expect(openFast.pricePerThousandInputTokens).toBeGreaterThan(0)
    expect(openFast.pricePerThousandOutputTokens).toBeGreaterThan(0)
  })
})
