import { describe, expect, test } from "bun:test"
import {
  FileValidationError,
  FileSizeExceededError,
  createFileValidationError,
  createFileSizeError,
  handleDataSourceError,
  isDataSourceError,
} from "@/integrations/dataSource/errors"

const arrayBufferFn = async () =>
  new TextEncoder().encode("id,amount\n1,9.99\n").buffer

describe("createFileValidationError: stable rejection paths", () => {
  test("rejects a genuinely empty file (size 0)", () => {
    const error = createFileValidationError({
      name: "empty.csv",
      size: 0,
      arrayBuffer: arrayBufferFn,
    } as unknown as File)

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.message).toContain("Empty")
  })

  test("rejects a file without a name", () => {
    const error = createFileValidationError({
      size: 1024,
      arrayBuffer: arrayBufferFn,
    } as unknown as File)

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.message).toContain("name")
  })

  test("rejects a file whose contents cannot be read", () => {
    const error = createFileValidationError({
      name: "readonly.csv",
      size: 1024,
    } as unknown as File)

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.message).toContain("read")
  })
})

describe("handleDataSourceError / isDataSourceError: stable error handling", () => {
  test("passes an existing DataSourceError through unchanged", () => {
    const original = new FileValidationError("Some validation failure")
    const result = handleDataSourceError(original)

    expect(result).toBe(original)
    expect(isDataSourceError(result)).toBe(true)
  })

  test("converts a generic Error into a FileProcessingError", () => {
    const result = handleDataSourceError(new Error("boom"), "report.csv")

    expect(isDataSourceError(result)).toBe(true)
    expect(result.code).toBe("FILE_PROCESSING_ERROR")
  })

  test("createFileSizeError produces a FileSizeExceededError with correct code", () => {
    const error = createFileSizeError(50 * 1024 * 1024, 10)

    expect(error).toBeInstanceOf(FileSizeExceededError)
    expect(error.code).toBe("FILE_VALIDATION_ERROR")
  })
})
