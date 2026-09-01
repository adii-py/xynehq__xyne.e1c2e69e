import { getAvailableModels } from "@/ai/modelConfig"
import { describe, expect, test } from "bun:test"

describe("remaining Vertex AI models stay available", () => {
  const vertexModels = () =>
    getAvailableModels({
      VertexProjectId: "xyne-test",
      VertexRegion: "us-central1",
    })

  test("still exposes Vertex Claude Sonnet 4", () => {
    const labels = vertexModels().map((m) => m.labelName)
    expect(labels).toContain("Claude Sonnet 4")
  })

  test("still exposes Vertex Gemini 2.5 Pro", () => {
    const labels = vertexModels().map((m) => m.labelName)
    expect(labels).toContain("Gemini 2.5 Pro")
  })

  test("still exposes Vertex Gemini 2.5 Flash", () => {
    const labels = vertexModels().map((m) => m.labelName)
    expect(labels).toContain("Gemini 2.5 Flash")
  })
})

describe("provider gating for available models", () => {
  test("returns no models without an active provider config", () => {
    const models = getAvailableModels({})
    expect(models).toHaveLength(0)
  })
})
