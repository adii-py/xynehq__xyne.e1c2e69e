import { describe, expect, test } from "bun:test"
import { buildOpenAiImageDescribePayload } from "@/lib/describeImageWithllm"

describe("buildOpenAiImageDescribePayload config fields", () => {
  test("sets the model id on the payload", () => {
    const payload = buildOpenAiImageDescribePayload(
      Buffer.from("abc"),
      "gpt-4o-mini",
      "photo.png",
      "Describe it",
    )
    expect(payload.model).toBe("gpt-4o-mini")
  })

  test("uses the model's sampling and length settings", () => {
    const payload = buildOpenAiImageDescribePayload(
      Buffer.from("abc"),
      "model-x",
      "photo.png",
      "Describe it",
    )
    expect(payload.temperature).toBe(0.2)
    expect(payload.max_tokens).toBe(512)
    expect(payload.stream).toBe(false)
  })

  test("produces a single user message for the vision request", () => {
    const payload = buildOpenAiImageDescribePayload(
      Buffer.from("abc"),
      "model-x",
      "photo.png",
      "Describe it",
    )
    expect(payload.messages).toHaveLength(1)
    expect(payload.messages[0].role).toBe("user")
  })
})
