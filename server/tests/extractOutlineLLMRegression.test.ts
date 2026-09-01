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

describe("extractOutlineWithllm - stable fallback behavior", () => {
  test("returns undefined when no LLM provider is configured", async () => {
    const result = await extractOutlineWithllm(
      "some document with a table of contents",
    )
    expect(result).toBeUndefined()
  })

  test("ignores an LLM reply that is too short to be an outline", async () => {
    process.env.LITELLM_BASE_URL = "http://localhost:4000"
    process.env.LITELLM_API_KEY = "test-key"
    global.fetch = (async () =>
      jsonResponse({
        choices: [{ message: { content: "Outline" } }],
      })) as typeof fetch

    const result = await extractOutlineWithllm("some document text")
    expect(result).toBeUndefined()
  })

  test("returns undefined when the LLM endpoint fails (request throws)", async () => {
    process.env.LITELLM_BASE_URL = "http://localhost:4000"
    process.env.LITELLM_API_KEY = "test-key"
    global.fetch = (async () => {
      throw new Error("connection refused")
    }) as typeof fetch

    const result = await extractOutlineWithllm("some document text")
    expect(result).toBeUndefined()
  })
})
