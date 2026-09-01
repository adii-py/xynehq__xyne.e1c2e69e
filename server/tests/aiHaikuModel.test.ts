import { describe, expect, test, beforeEach } from "bun:test"
import config from "@/config"
import { getAvailableModels } from "@/ai/fetchModels"

const HAIKU_ACTUAL_NAME = "vertex_ai/claude-haiku-4-5@20251001"

const litellmProvider = {
  LiteLLMApiKey: "test-key",
  LiteLLMBaseUrl: "http://litellm.test:4000",
}

describe("LiteLLM Claude Haiku 4.5 availability", () => {
  beforeEach(() => {
    config.allowHaiku45 = true
  })

  test("Claude Haiku 4.5 model is part of the available LiteLLM catalog", async () => {
    const models = await getAvailableModels(litellmProvider)

    const haiku = models.find((m) => m.actualName === HAIKU_ACTUAL_NAME)

    expect(haiku).toBeTruthy()
    expect(haiku?.provider).toBe("LiteLLM")
    expect(haiku?.labelName).toBe("Claude Haiku 4.5")
  })

  test("Claude Haiku 4.5 model is advertised under its Claude Haiku identity", async () => {
    const models = await getAvailableModels(litellmProvider)

    const haiku = models.find((m) => m.actualName === HAIKU_ACTUAL_NAME)

    expect(haiku).toBeTruthy()
    expect(haiku?.labelName).toContain("Claude Haiku")
  })
})
