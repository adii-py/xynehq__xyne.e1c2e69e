import { describe, expect, test } from "bun:test"
import { buildOpenAiImageDescribePayload, describeImageWithllm } from "@/lib/describeImageWithllm"

describe("buildOpenAiImageDescribePayload (stable fields)", () => {
  test("sets the model identifier and sampling/token options", () => {
    const image = Buffer.from("abc")
    const payload = buildOpenAiImageDescribePayload(image, "my-cool-model", "x.png")

    expect(payload.model).toBe("my-cool-model")
    expect(payload.temperature).toBe(0.2)
    expect(payload.max_tokens).toBe(512)
    expect(payload.stream).toBe(false)
  })

  test("produces a 512-token capped non-streaming completion request regardless of image size", () => {
    const small = buildOpenAiImageDescribePayload(Buffer.from("a"), "m", "a.png")
    const large = buildOpenAiImageDescribePayload(Buffer.alloc(2048, 7), "m", "a.png")

    expect(small.max_tokens).toBe(512)
    expect(large.max_tokens).toBe(512)
    expect(small.stream).toBe(false)
    expect(large.stream).toBe(false)
  })
})

describe("describeImageWithllm error path", () => {
  test("returns a fallback message when the LLM endpoint is not configured", async () => {
    // No LITELLM_* env vars are set in the test environment, so config is empty.
    const result = await describeImageWithllm(Buffer.from("abc"), "x.png")
    expect(result).toBe("No description returned.")
  })
})
