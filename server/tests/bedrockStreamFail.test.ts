import { describe, expect, test } from "bun:test"
import { BedrockProvider } from "@/ai/provider/bedrock"
import { Models } from "@/ai/types"
import config from "@/config"

const { StartThinkingToken, EndThinkingToken } = config

// Replicates the one-shot nature of a real network stream: the stream can be
// read exactly once. Any attempt to iterate it again yields nothing.
function oneShotStream<T>(chunks: T[]): AsyncIterable<T> {
  let consumed = false
  return {
    [Symbol.asyncIterator]() {
      if (consumed) {
        return {
          async next() {
            return { value: undefined, done: true }
          },
        }
      }
      consumed = true
      let index = 0
      return {
        async next() {
          if (index < chunks.length) {
            return { value: chunks[index++], done: false }
          }
          return { value: undefined, done: true }
        },
      }
    },
  }
}

function makeProvider(stream: AsyncIterable<any>) {
  const client = {
    async send() {
      return { stream }
    },
  }
  return new BedrockProvider(client as any)
}

async function collectText(provider: BedrockProvider, params: any) {
  const parts: string[] = []
  for await (const chunk of provider.converseStream([], params)) {
    if (chunk.text) parts.push(chunk.text)
  }
  return parts.join("")
}

describe("Bedrock converseStream reasoning + normal response", () => {
  test("preserves normal text emitted after reasoning in the same stream", async () => {
    const chunks = [
      { contentBlockDelta: { delta: { reasoningContent: { text: "think step 1" } } } },
      { contentBlockDelta: { delta: { reasoningContent: { text: " and step 2" } } } },
      { contentBlockStop: {} },
      { contentBlockDelta: { delta: { text: "Hello" } } },
      { contentBlockDelta: { delta: { text: " world" } } },
    ]
    const provider = makeProvider(oneShotStream(chunks))
    const text = await collectText(provider, {
      modelId: Models.Claude_Sonnet_4,
      stream: true,
      reasoning: true,
    })
    // Reasoning wrapped with thinking tokens AND the trailing normal response kept.
    expect(text).toContain(
      `${StartThinkingToken}think step 1 and step 2${EndThinkingToken}`,
    )
    expect(text).toContain("Hello world")
  })

  test("keeps the normal response when reasoning is enabled but no reasoning is produced", async () => {
    const chunks = [
      { contentBlockDelta: { delta: { text: "Direct" } } },
      { contentBlockDelta: { delta: { text: " answer" } } },
    ]
    const provider = makeProvider(oneShotStream(chunks))
    const text = await collectText(provider, {
      modelId: Models.Claude_Sonnet_4,
      stream: true,
      reasoning: true,
    })
    expect(text).toBe("Direct answer")
  })
})
