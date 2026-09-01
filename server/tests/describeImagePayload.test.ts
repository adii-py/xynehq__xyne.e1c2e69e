import { describe, expect, test } from "bun:test"
import { buildOpenAiImageDescribePayload } from "@/lib/describeImageWithllm"

const defaultVisionPrompt =
  "If the image contains a meaningful object, diagram, or visual content worth describing, provide only a concise and detailed description. Otherwise, if the image appears to be a logo, icon, background, watermark, or contains no significant content, respond exactly with: Image is not worth describing."

describe("buildOpenAiImageDescribePayload", () => {
  test("includes the user prompt text in the user message content", () => {
    const image = Buffer.from("fake-image-bytes")
    const payload = buildOpenAiImageDescribePayload(
      image,
      "model-1",
      "photo.png",
      "Describe the colors in this image",
    )

    const userMessage = payload.messages[0]
    expect(userMessage.role).toBe("user")
    const content = userMessage.content
    const textPart = Array.isArray(content)
      ? content.find((part) => part.type === "text")
      : undefined
    expect(textPart).toBeDefined()
    expect((textPart as { text: string }).text).toBe(
      "Describe the colors in this image",
    )
  })

  test("embeds the image as a base64 data URL in the user message content", () => {
    const image = Buffer.from("hello-world-image")
    const expectedBase64 = image.toString("base64")
    const payload = buildOpenAiImageDescribePayload(
      image,
      "model-1",
      "photo.png",
      "Describe this image",
    )

    const userMessage = payload.messages[0]
    const content = userMessage.content
    const imagePart = Array.isArray(content)
      ? content.find((part) => part.type === "image_url")
      : undefined
    expect(imagePart).toBeDefined()
    const imageUrl = (imagePart as {
      image_url: { url: string }
    }).image_url.url
    expect(imageUrl).toBe(`data:image/png;base64,${expectedBase64}`)
  })

  test("falls back to the default vision prompt when no custom prompt is given", () => {
    const image = Buffer.from("no-prompt-image")
    const payload = buildOpenAiImageDescribePayload(
      image,
      "model-1",
      "photo.jpg",
    )

    const userMessage = payload.messages[0]
    const content = userMessage.content
    const textPart = Array.isArray(content)
      ? content.find((part) => part.type === "text")
      : undefined
    expect(textPart).toBeDefined()
    expect((textPart as { text: string }).text).toBe(defaultVisionPrompt)
  })
})
