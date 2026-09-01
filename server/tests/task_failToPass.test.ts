import { describe, expect, test } from "bun:test"
import { fetchModelConfigs } from "@/ai/fetchModels"

describe("fetchModelConfigs static LiteLLM fallback", () => {
  test("falls back to static LiteLLM models when the model-info API returns no models", async () => {
    const models = await fetchModelConfigs()
    // With no LiteLLM API key configured, the model-info API returns no data.
    // fetchModelConfigs must still surface the static LiteLLM catalog.
    expect(models.length).toBeGreaterThan(0)
    for (const model of models) {
      expect(model.provider).toBe("LiteLLM")
    }
  })

  test("includes the newly registered Nemotron model but excludes allowlist-disabled Claude 4.6 models", async () => {
    const models = await fetchModelConfigs()
    const nemotron = models.find((m) => m.actualName === "nemotron")
    expect(nemotron).toBeDefined()
    expect(nemotron?.labelName).toBe("Nemotron")
    expect(nemotron?.reasoning).toBe(true)
    expect(nemotron?.deepResearch).toBe(false)

    // With the Claude 4.6 allowlist flags disabled (default), those models
    // must not leak into the static fallback.
    const leakedClaude46 = models.some(
      (m) => m.actualName === "claude-sonnet-4-6" || m.actualName === "claude-opus-4-6",
    )
    expect(leakedClaude46).toBe(false)
  })
})
