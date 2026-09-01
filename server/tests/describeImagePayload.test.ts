import { describe, expect, test } from "bun:test"
import { buildOpenAiImageDescribePayload } from "@/lib/describeImageWithllm"

const DEFAULT_VISION_PROMPT =
  "If the image contains a meaningful object, diagram, or visual content worth describing, provide only a concise and detailed description. Otherwise, if the image appears to be a logo, icon, background, watermark, or contains no significant content, respond exactly with: Image is not worth describing."

describe("buildOpenAiImageDescribePayload", () => {
  test("includes a user message with prompt text and image data as a data URL", () => {
    const image = Buffer.from("fake-png-bytes-1234")
    const payload = buildOpenAiImageDescribePayload(image, "gpt-4o-mini", "photo.png")

    // The request must actually contain conversation content for the model.
    expect(payload.messages).toBeDefined()
    expect(payload.messages).toHaveLength(1)
    const msg = payload.messages[0]
    expect(msg.role).toBe("user")

    const content = msg.content as Array<{
      type: string
      text?: string
      image_url?: { url: string }
    }>
    expect(Array.isArray(content)).toBe(true)
    expect(content).toHaveLength(2)

    const textPart = content[0]
    const imagePart = content[1]
    expect(textPart.type).toBe("text")
    expect(textPart.text).toBe(DEFAULT_VISION_PROMPT)

    expect(imagePart.type).toBe("image_url")
    expect(imagePart.image_url?.url).toBe(
      `data:image/png;base64,${image.toString("base64")}`,
    )
  })

  test("uses a custom prompt and derives the MIME type from the file extension", () => {
    const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0a, 0x0b, 0x0c, 0x0d])
    const payload = buildOpenAiImageDescribePayload(
      image,
      "gpt-4o-mini",
      "logo.jpg",
      "Describe this brand logo in one sentence.",
    )

    expect(payload.messages).toBeDefined()
    const content = payload.messages[0].content as Array<{
      type: string
      text?: string
      image_url?: { url: string }
    }>
    const textPart = content.find((c) => c.type === "text")
    const imagePart = content.find((c) => c.type === "image_url")

    expect(textPart?.text).toBe("Describe this brand logo in one sentence.")
    expect(imagePart?.image_url?.url).toBe(
      `data:image/jpeg;base64,${image.toString("base64")}`,
    )
  })

  test("falls back to image/png MIME for an unrecognized file extension", () => {
    const image = Buffer.from("some-bytes")
    const payload = buildOpenAiImageDescribePayload(image, "gpt-4o-mini", "blob.unknown")

    const content = payload.messages[0].content as Array<{
      type: string
      image_url?: { url: string }
    }>
    const imagePart = content.find((c) => c.type === "image_url")
    expect(imagePart?.image_url?.url).toBe(
      `data:image/png;base64,${image.toString("base64")}`,
    )
  })
})
