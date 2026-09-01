import { describe, expect, test } from "bun:test"
import { createSearchIntroBlocks } from "@/integrations/slack/formatters"
import { createSharedResultBlocks } from "@/integrations/slack/formatters"
import { createFileSizeError, FileSizeExceededError } from "@/integrations/dataSource/errors"

describe("held-out regression: adjacent stable formatter + error behavior", () => {
  test("search introduction blocks keep their message shape", () => {
    const blocks = createSearchIntroBlocks("U12345", 7)
    expect(Array.isArray(blocks)).toBe(true)
    expect(blocks[0].type).toBe("section")
    const text = (blocks[0] as any).text.text as string
    expect(text).toContain("<@U12345>")
    expect(text).toContain("7 results")
  })

  test("shared result blocks keep title, attribution, and source link", () => {
    const blocks = createSharedResultBlocks(
      "U99",
      "https://docs.example.com/a",
      "Deployment Guide",
      "Step by step instructions",
      "doc • By Jane",
      "how to deploy",
    )

    const firstText = (blocks[0] as any).text.text as string
    expect(firstText).toContain("*Deployment Guide*")
    expect(firstText).toContain("Step by step instructions")

    const sharedBy = (blocks[1] as any).text.text as string
    expect(sharedBy).toContain("Shared by <@U99>")
    expect(sharedBy).toContain('"how to deploy"')

    const viewOriginal = blocks[blocks.length - 1] as any
    expect(viewOriginal.text.text).toContain("View original document")
  })

  test("file-size errors expose expected status, category, and detail shape", () => {
    const err = createFileSizeError(5 * 1024 * 1024, 10)
    expect(err).toBeInstanceOf(FileSizeExceededError)
    expect(err.code).toBe("FILE_VALIDATION_ERROR")
    expect(err.message).toContain("exceeds maximum allowed limit of 10MB")
    expect(typeof err.userMessage).toBe("string")
    expect(err.userMessage).toContain("Maximum allowed size is 10MB")
  })
})
