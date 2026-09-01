import { describe, expect, test } from "bun:test"
import { BedrockProvider } from "@/ai/provider/bedrock"
import { Models } from "@/ai/types"
import config from "@/config"

const { StartThinkingToken, EndThinkingToken } = config

// Stream that can be consumed once (one-shot), like a real network stream.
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

async function collect(provider: BedrockProvider, params: any) {
  const texts: string[] = []
  const metadatas: any[] = []
  for await (const chunk of provider.converseStream([], params)) {
    if (chunk.text || chunk.text === "") texts.push(chunk.text)
    if (chunk.metadata !== undefined) metadatas.push(chunk.metadata)
  }
  return { text: texts.join(""), metadatas }
}

describe("Bedrock converseStream (reasoning disabled)", () => {
  test("streams normal text deltas in order when reasoning is not requested", async () => {
    const chunks = [
      { contentBlockDelta: { delta: { text: "The" } } },
      { contentBlockDelta: { delta: { text: " answer" } } },
      { contentBlockDelta: { delta: { text: " is 42." } } },
    ]
    const provider = makeProvider(oneShotStream(chunks))
    const { text } = await collect(provider, {
      modelId: Models.Claude_Sonnet_4,
      stream: true,
      reasoning: false,
    })
    expect(text).toBe("The answer is 42.")
  })

  test("passes through metadata without injecting thinking tokens when not reasoning", async () => {
    const chunks = [
      {
        contentBlockDelta: { delta: { text: "Hi" } },
        metadata: { marker: "chunk-a" },
      },
      {
        contentBlockDelta: { delta: { text: " there" } },
        metadata: { marker: "chunk-b" },
      },
    ]
    const provider = makeProvider(oneShotStream(chunks))
    const { text, metadatas } = await collect(provider, {
      modelId: Models.Claude_Sonnet_4,
      stream: true,
      reasoning: false,
    })
    expect(text).toBe("Hi there")
    // Reasoning-disabled streaming must not wrap output in thinking tokens.
    expect(text).not.toContain(StartThinkingToken)
    expect(text).not.toContain(EndThinkingToken)
    expect(metadatas).toEqual([{ marker: "chunk-a" }, { marker: "chunk-b" }])
  })
})
