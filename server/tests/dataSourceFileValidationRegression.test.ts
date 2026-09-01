import { describe, expect, test } from "bun:test"
import {
  createFileValidationError,
  FileValidationError,
} from "@/integrations/dataSource/errors"

const validFile = (overrides: Partial<File> = {}): File => {
  return {
    name: "report.txt",
    size: 1024,
    type: "text/plain",
    arrayBuffer: async () => new ArrayBuffer(1024),
    slice: () => new Blob() as any,
    stream: () => new ReadableStream(),
    text: async () => "",
    lastModified: 12345,
    webkitRelativePath: "",
    ...overrides,
  } as File
}

describe("createFileValidationError with a present file name", () => {
  test("still rejects a file that is missing size information", () => {
    const error = createFileValidationError(
      validFile({ size: undefined as unknown as number }),
    )

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.code).toBe("FILE_VALIDATION_ERROR")
    expect(error.message.toLowerCase()).toInclude("size")
  })

  test("still rejects a file that cannot read its contents (no arrayBuffer)", () => {
    const error = createFileValidationError(
      validFile({ arrayBuffer: undefined as unknown as File["arrayBuffer"] }),
    )

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.code).toBe("FILE_VALIDATION_ERROR")
    expect(error.message.toLowerCase()).toInclude("read")
  })

  test("still rejects an empty file even when its name is present", () => {
    const error = createFileValidationError(validFile({ size: 0 }))

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.code).toBe("FILE_VALIDATION_ERROR")
    expect(error.message.toLowerCase()).toInclude("empty")
  })
})
