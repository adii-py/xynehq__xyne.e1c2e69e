import { getAvailableModels } from "@/ai/modelConfig"
import { describe, expect, test } from "bun:test"

describe("removed Vertex Claude models are no longer exposed", () => {
  const vertexModels = () =>
    getAvailableModels({
      VertexProjectId: "xyne-test",
      VertexRegion: "us-central1",
    })

  test("does not expose Vertex Claude 3.7 Sonnet", () => {
    const models = vertexModels()
    const labels = models.map((m) => m.labelName)
    const actualNames = models.map((m) => m.actualName)
    expect(labels).not.toContain("Claude 3.7 Sonnet")
    expect(actualNames).not.toContain("claude-3-7-sonnet@20250219")
  })

  test("does not expose Vertex Claude 3.5 Sonnet", () => {
    const models = vertexModels()
    const labels = models.map((m) => m.labelName)
    const actualNames = models.map((m) => m.actualName)
    expect(labels).not.toContain("Claude 3.5 Sonnet")
    expect(actualNames).not.toContain("claude-3-5-sonnet-v2@20241022")
  })
})
