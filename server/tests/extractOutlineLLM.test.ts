import { afterEach, beforeEach, describe, expect, test } from "bun:test"
import { extractOutlineWithllm } from "../lib/extractOutlineWithLLM"

const originalFetch = global.fetch
const originalEnv = { ...process.env }

function jsonResponse(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  } as Response
}

beforeEach(() => {
  for (const key of [
    "LITELLM_BASE_URL",
    "LITELLM_API_KEY",
    "OPENAI_API_BASE",
    "OPENAI_API_KEY",
    "LLM_API_ENDPOINT",
    "LLM_MODEL_NAME",
    "VERTEX_PROJECT_ID",
    "GOOGLE_CLOUD_PROJECT",
    "GCLOUD_PROJECT",
    "GCP_PROJECT_ID",
  ]) {
    delete process.env[key]
  }
})

afterEach(() => {
  global.fetch = originalFetch
  process.env = { ...originalEnv }
})

describe("extractOutlineWithllm - LiteLLM/OpenAI endpoint", () => {
  test("returns the LLM outline when a real outline is provided (no NO_OUTLINE)", async () => {
    process.env.LITELLM_BASE_URL = "http://localhost:4000"
    process.env.LITELLM_API_KEY = "test-key"
    global.fetch = (async () =>
      jsonResponse({
        choices: [
          {
            message: {
              content: "- Chapter 1 (Page 1)\n- Chapter 2 (Page 4)",
            },
          },
        ],
      })) as typeof fetch

    const result = await extractOutlineWithllm("some document text")
    expect(result).toBe("- Chapter 1 (Page 1)\n- Chapter 2 (Page 4)")
  })

  test("returns undefined when the LLM reports NO_OUTLINE", async () => {
    process.env.LITELLM_BASE_URL = "http://localhost:4000"
    process.env.LITELLM_API_KEY = "test-key"
    global.fetch = (async () =>
      jsonResponse({
        choices: [
          {
            message: {
              content: "NO_OUTLINE\nNo table of contents is present.",
            },
          },
        ],
      })) as typeof fetch

    const result = await extractOutlineWithllm("some document text")
    expect(result).toBeUndefined()
  })

  test("returns undefined when the LLM response embeds NO_OUTLINE in a longer message", async () => {
    process.env.LITELLM_BASE_URL = "http://localhost:4000"
    process.env.LITELLM_API_KEY = "test-key"
    global.fetch = (async () =>
      jsonResponse({
        choices: [
          {
            message: {
              content:
                "This document does not have a table of contents. NO_OUTLINE. Please try again later.",
            },
          },
        ],
      })) as typeof fetch

    const result = await extractOutlineWithllm("some document text")
    expect(result).toBeUndefined()
  })
})

describe("extractOutlineWithllm - Ollama endpoint", () => {
  test("returns the LLM outline from the Ollama response", async () => {
    process.env.LLM_API_ENDPOINT = "http://localhost:11434/api/generate"
    process.env.LLM_MODEL_NAME = "gemma2"
    global.fetch = (async () =>
      jsonResponse({
        response: "- Introduction (Page 1)\n- Methodology (Page 3)",
      })) as typeof fetch

    const result = await extractOutlineWithllm("some document text")
    expect(result).toBe("- Introduction (Page 1)\n- Methodology (Page 3)")
  })

  test("returns undefined when the Ollama response is NO_OUTLINE", async () => {
    process.env.LLM_API_ENDPOINT = "http://localhost:11434/api/generate"
    process.env.LLM_MODEL_NAME = "gemma2"
    global.fetch = (async () =>
      jsonResponse({
        response: "NO_OUTLINE\nNo outline is present in this document.",
      })) as typeof fetch

    const result = await extractOutlineWithllm("some document text")
    expect(result).toBeUndefined()
  })
})
