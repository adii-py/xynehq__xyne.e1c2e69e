import { describe, expect, test } from "bun:test"
import { buildOpenAiImageDescribePayload } from "@/lib/describeImageWithllm"
import { createAgentConversationModal } from "@/integrations/slack/formatters"
import { createFileValidationError } from "@/integrations/dataSource/errors"

describe("held-out boundary repair (image + modal + file validation)", () => {
  test("empty image still yields a valid structured request payload", () => {
    const payload = buildOpenAiImageDescribePayload(
      Buffer.alloc(0),
      "gpt-4o-mini",
      "empty.webp",
    )

    expect(payload.model).toBe("gpt-4o-mini")
    expect(payload.temperature).toBe(0.2)
    expect(payload.max_tokens).toBe(512)
    expect(Array.isArray(payload.messages)).toBe(true)
    expect(payload.messages[0].role).toBe("user")

    const content = payload.messages[0].content as Array<{ type: string }>
    expect(Array.isArray(content)).toBe(true)
    expect(content.some((c) => c.type === "text")).toBe(true)
    const imagePart = content.find((c) => c.type === "image_url") as any
    expect(imagePart).toBeTruthy()
    expect(imagePart.image_url.url).toContain("data:image/webp;base64,")
  })

  test("agent modal stays valid when optional description and history are absent", () => {
    const modal = createAgentConversationModal("agent-1", "Research Bot")

    expect(modal.type).toBe("modal")
    expect(modal.callback_id).toBe("agent_conversation_agent-1")
    expect(modal.title.text).toBe("Chat: Research Bot")

    const hasInput = modal.blocks.some((b: any) => b.type === "input")
    expect(hasInput).toBe(true)
  })

  test("agent modal still returns an input block when conversation history is present", () => {
    const modal = createAgentConversationModal(
      "agent-1",
      "Research Bot",
      undefined,
      [{ role: "user", content: "Summarize the docs" }],
    )

    const hasInput = modal.blocks.some((b: any) => b.type === "input")
    expect(hasInput).toBe(true)
  })

  test("file missing a name reports the missing-name validation error", () => {
    const err = createFileValidationError({
      size: 0,
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    } as any)

    expect(err.code).toBe("FILE_VALIDATION_ERROR")
    expect(err.message).toBe("Invalid file: missing name")
  })
})
