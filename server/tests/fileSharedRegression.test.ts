import { describe, expect, test } from "bun:test"
import {
  createFileValidationError,
  createUnsupportedTypeError,
  handleDataSourceError,
} from "@/integrations/dataSource/errors"
import { createSearchIntroBlocks } from "@/integrations/slack/formatters"

describe("stable file validation variants", () => {
  test("createFileValidationError keeps category for a file missing a name", () => {
    const err = createFileValidationError({ size: 100 } as File)
    expect(err.code).toBe("FILE_VALIDATION_ERROR")
    expect(err.message).toContain("missing name")
  })

  test("handleDataSourceError dispatches ENOENT to a file processing error", () => {
    const err = handleDataSourceError(
      new Error("ENOENT: no such file or directory"),
      "f.txt",
    )
    expect(err.code).toBe("FILE_PROCESSING_ERROR")
    expect(err.message).toContain("File not found")
  })

  test("handleDataSourceError passes existing data source errors through unchanged", () => {
    const ds = createUnsupportedTypeError("image/gif", ["text/plain", "text/csv"])
    const out = handleDataSourceError(ds, "f.txt")
    expect(out).toBe(ds)
    expect(out.code).toBe("FILE_VALIDATION_ERROR")
  })
})

describe("stable search introduction formatting", () => {
  test("createSearchIntroBlocks preserves the introduction message format", () => {
    const blocks = createSearchIntroBlocks("U1", 5)
    expect(JSON.stringify(blocks)).toContain(
      "Hey <@U1>! I found 5 results for your query.",
    )
  })
})
