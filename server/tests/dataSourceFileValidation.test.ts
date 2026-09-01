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

describe("createFileValidationError missing-name handling", () => {
  test("rejects a file whose name is undefined with a missing-name error", () => {
    const error = createFileValidationError(
      validFile({ name: undefined as unknown as string }),
    )

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.code).toBe("FILE_VALIDATION_ERROR")
    expect(error.message.toLowerCase()).toInclude("name")
  })

  test("rejects a file whose name is an empty string with a missing-name error", () => {
    const error = createFileValidationError(validFile({ name: "" }))

    expect(error).toBeInstanceOf(FileValidationError)
    expect(error.code).toBe("FILE_VALIDATION_ERROR")
    expect(error.message.toLowerCase()).toInclude("name")
  })
})
