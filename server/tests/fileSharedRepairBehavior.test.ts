import { describe, expect, test } from "bun:test"
import { createFileSizeError } from "@/integrations/dataSource/errors"
import { createSharedResultBlocks } from "@/integrations/slack/formatters"

describe("file-size validation repair", () => {
  test("createFileSizeError returns error with documented category and size details", () => {
    const err = createFileSizeError(50 * 1024 * 1024, 10)
    expect(err).toBeInstanceOf(Error)
    expect(err.code).toBe("FILE_VALIDATION_ERROR")
    expect(err.userMessage).toContain("10")
    expect(err.message).toContain("50.00")
  })

  test("createFileSizeError with zero limit retains category and size details", () => {
    const err = createFileSizeError(1024 * 1024, 0)
    expect(err.code).toBe("FILE_VALIDATION_ERROR")
    expect(err.message).toContain("1.00")
    expect(err.userMessage).toContain("0")
  })
})

describe("shared slack result repair", () => {
  test("createSharedResultBlocks with null metadata returns valid blocks with title and attribution", () => {
    const blocks = createSharedResultBlocks(
      "U123",
      "https://example.com/doc",
      "Doc Title",
      "snippet text",
      null,
      "what is x",
    )
    expect(Array.isArray(blocks)).toBe(true)
    expect(blocks.length).toBeGreaterThan(0)
    const text = JSON.stringify(blocks)
    expect(text).toContain("Doc Title")
    expect(text).toContain("<@U123>")
    expect(text).toContain("View original document")
  })

  test("createSharedResultBlocks with empty metadata and no url is still valid", () => {
    const blocks = createSharedResultBlocks("U1", "", "T", "", "", "q")
    expect(Array.isArray(blocks)).toBe(true)
    expect(JSON.stringify(blocks)).toContain("T")
  })
})
