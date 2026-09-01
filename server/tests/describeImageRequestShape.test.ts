import { describe, expect, test } from "bun:test"
import { buildOpenAiImageDescribePayload } from "@/lib/describeImageWithllm"

// Adjacent, UNCHANGED behavior of the image-description request builder: the
// model routing, deterministic generation settings, and message framing were
// already correct and are not touched by the fix. These are regression guards.
describe("buildOpenAiImageDescribePayload stable request fields", () => {
  const sampleImage = Buffer.from("some-bytes-for-a-test")

  test("routes to the requested model id", () => {
    const payload = buildOpenAiImageDescribePayload(sampleImage, "gpt-4o-vision", "a.png")
    expect(payload.model).toBe("gpt-4o-vision")
  })

  test("keeps deterministic generation settings", () => {
    const payload = buildOpenAiImageDescribePayload(sampleImage, "gpt-4o-vision", "a.png")
    expect(payload.temperature).toBe(0.2)
    expect(payload.max_tokens).toBe(512)
    expect(payload.stream).toBe(false)
  })

  test("sends a single user message with the user role", () => {
    const payload = buildOpenAiImageDescribePayload(sampleImage, "gpt-4o-vision", "a.png")
    expect(payload.messages).toHaveLength(1)
    expect(payload.messages[0].role).toBe("user")
  })
})
