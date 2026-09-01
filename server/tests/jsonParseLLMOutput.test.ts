import { beforeEach, describe, expect, mock, test } from "bun:test"

// Same provider-module setup as the sibling extractBestDocumentIndexes tests so
// the public @/ai/provider module loads cleanly.
delete process.env.OPENAI_API_KEY
delete process.env.AWS_ACCESS_KEY
delete process.env.AWS_SECRET_KEY
process.env.OLLAMA_MODEL = "my-ollama-model"

mock.module("ollama", () => ({
  Ollama: class {
    constructor() {}
    async chat() {
      return { message: { content: "" } }
    }
  },
}))

const { jsonParseLLMOutput } = await import("@/ai/provider")

describe("jsonParseLLMOutput", () => {
  test("parses a json code block from surrounding prose", () => {
    const out = jsonParseLLMOutput(
      'Here is the result:\n```json\n{"name":"Ada","count":3}\n```',
    )
    expect(out).toEqual({ name: "Ada", count: 3 })
  })

  test("parses a plain JSON object", () => {
    expect(jsonParseLLMOutput('{"alpha":1,"beta":2}')).toEqual({
      alpha: 1,
      beta: 2,
    })
  })

  test("returns empty string for empty output", () => {
    expect(jsonParseLLMOutput("   ")).toBe("")
  })
})
