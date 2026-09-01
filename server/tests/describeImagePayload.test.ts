import { describe, expect, test } from "bun:test"
import { buildOpenAiImageDescribePayload } from "@/lib/describeImageWithllm"

describe("buildOpenAiImageDescribePayload", () => {
  const sampleImage = Buffer.from("fake-image-bytes-for-testing")

  function imagePart(payload: any) {
    const content = payload.messages[0].content
    if (!Array.isArray(content)) return null
    return content.find((item: any) => item.type === "image_url") ?? null
  }

  test("includes the image as a base64 data URL with the correct mime type for jpg", () => {
    const payload = buildOpenAiImageDescribePayload(sampleImage, "model-1", "street-sign.jpg")

    const img = imagePart(payload)
    expect(img).not.toBeNull()
    const expectedUrl = `data:image/jpeg;base64,${sampleImage.toString("base64")}`
    expect(img.image_url.url).toBe(expectedUrl)
  })

  test("includes the custom prompt text in the user message content", () => {
    const prompt = "Summarize the trend in this chart in one sentence."
    const payload = buildOpenAiImageDescribePayload(sampleImage, "model-1", "chart.png", prompt)

    const content = payload.messages[0].content
    expect(Array.isArray(content)).toBe(true)
    const textPart = content.find((item: any) => item.type === "text")
    expect(textPart).toBeDefined()
    expect(textPart.text).toBe(prompt)
  })

  test("uses the correct mime type for png files", () => {
    const payload = buildOpenAiImageDescribePayload(sampleImage, "model-1", "chart.png")

    const img = imagePart(payload)
    expect(img).not.toBeNull()
    const expectedUrl = `data:image/png;base64,${sampleImage.toString("base64")}`
    expect(img.image_url.url).toBe(expectedUrl)
  })

  test("falls back to png mime type for unknown file extensions", () => {
    const payload = buildOpenAiImageDescribePayload(sampleImage, "model-1", "image.unknown")

    const img = imagePart(payload)
    expect(img).not.toBeNull()
    const expectedUrl = `data:image/png;base64,${sampleImage.toString("base64")}`
    expect(img.image_url.url).toBe(expectedUrl)
  })

  test("does not send an empty user message: content is present and non-empty", () => {
    const payload = buildOpenAiImageDescribePayload(sampleImage, "model-1", "photo.jpg", "Describe this")

    const content = payload.messages[0].content
    expect(Array.isArray(content)).toBe(true)
    expect(content.length).toBeGreaterThan(0)
  })
})
