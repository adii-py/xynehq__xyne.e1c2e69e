import { describe, expect, test } from "bun:test"
import {
  createFileValidationError,
  FileValidationError,
} from "@/integrations/dataSource/errors"

const validName = "settlement-2024-05.csv"
const arrayBufferFn = async () =>
  new TextEncoder().encode("id,amount\n1,9.99\n").buffer

describe("createFileValidationError: missing size information", () => {
  test("rejects a file that reports no size property at all", () => {
    // A streaming/upload client may produce a file-like object without a size field.
    const file = {
      name: validName,
      arrayBuffer: arrayBufferFn,
    }
    const error = createFileValidationError(file as unknown as File)

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.code).toBe("FILE_VALIDATION_ERROR")
    // The validation error must call out the missing size up front,
    // not fall through to an unrelated/unknown error.
    expect(error.message).toContain("size")
  })

  test("rejects a file whose size is present but not a numeric value", () => {
    // Some clients populate size as a string or null instead of a number.
    const file = {
      name: validName,
      size: "12345",
      arrayBuffer: arrayBufferFn,
    }
    const error = createFileValidationError(file as unknown as File)

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.code).toBe("FILE_VALIDATION_ERROR")
    expect(error.message).toContain("size")
  })
})
