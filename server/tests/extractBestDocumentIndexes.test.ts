import { beforeEach, describe, expect, mock, test } from "bun:test"

// Force the real config to fall through to the Ollama provider so the
// public extractBestDocumentIndexes export can be exercised against a
// mocked LLM client.
delete process.env.OPENAI_API_KEY
delete process.env.AWS_ACCESS_KEY
delete process.env.AWS_SECRET_KEY
process.env.OLLAMA_MODEL = "my-ollama-model"

const DEFAULT_MODEL = "my-ollama-model"

let chatContent = ""
const capturedChatCalls: any[] = []

mock.module("ollama", () => ({
  Ollama: class {
    constructor() {}
    async chat(opts: any) {
      capturedChatCalls.push(opts)
      return { message: { content: chatContent } }
    }
  },
}))

const { extractBestDocumentIndexes } = await import("@/ai/provider")

const run = (messages: any[] = []) =>
  extractBestDocumentIndexes(
    "current user query",
    ["retrieved doc 1", "retrieved doc 2"],
    { modelId: DEFAULT_MODEL, stream: false },
    messages,
  )

describe("extractBestDocumentIndexes", () => {
  beforeEach(() => {
    capturedChatCalls.length = 0
  })

  test("returns numeric indexes from an <indexes> block", async () => {
    chatContent = "<indexes>[1, 3, 5]</indexes>"
    await expect(run()).resolves.toEqual([1, 3, 5])
  })

  test("returns numeric indexes from a bare JSON array without tags", async () => {
    chatContent = "[0, 2, 4]"
    await expect(run()).resolves.toEqual([0, 2, 4])
  })

  test("discards string-number entries the model returns", async () => {
    chatContent = "<indexes>[\"0\", \"2\"]</indexes>"
    await expect(run()).resolves.toEqual([])
  })

  test("places the current query after prior conversation messages", async () => {
    chatContent = "<indexes>[9]</indexes>"
    const history = [
      { role: "user", content: [{ text: "history message one" }] },
      { role: "assistant", content: [{ text: "history message two" }] },
    ]
    await run(history)

    expect(capturedChatCalls.length).toBe(1)
    const sent = capturedChatCalls[0].messages as Array<{ content: string; role: string }>
    const contents = sent
      .filter((m) => m.role !== "system")
      .map((m) => m.content)
    expect(contents).toEqual([
      "history message one",
      "history message two",
      "current user query",
    ])
  })
})
