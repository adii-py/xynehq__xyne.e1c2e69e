import { describe, expect, test } from "bun:test"
import { validateFileUpload } from "@/api/workflowFileHandler"
import type { FileValidationRule } from "@/api/workflowFileHandler"

const pdfRule: FileValidationRule = {
  allowedTypes: ["pdf", "png"],
  maxSize: 5 * 1024 * 1024, // 5MB
  required: true,
}

function makeFile(name: string, content: string, type: string): File {
  return new File([content], name, { type })
}

describe("validateFileUpload - workflow file type & size enforcement", () => {
  test("rejects a file whose extension is not in allowedTypes", () => {
    const txt = makeFile("notes.txt", "plain text", "text/plain")
    const result = validateFileUpload(txt, pdfRule)

    expect(result.isValid).toBe(false)
    expect(result.error).toBeTruthy()
    expect(result.error).toContain("not allowed")
    expect(result.error).toContain("pdf")
    expect(result.error).toContain("png")
  })

  test("rejects a file that exceeds the max size", () => {
    // 6MB of content, over the 5MB limit
    const big = makeFile("big.pdf", "x".repeat(6 * 1024 * 1024), "application/pdf")
    const result = validateFileUpload(big, pdfRule)

    expect(result.isValid).toBe(false)
    expect(result.error).toBeTruthy()
    expect(result.error).toContain("exceeds")
  })

  test("accepts a file matching an allowed extension within size limit", () => {
    const ok = makeFile("invoice.pdf", "pdf bytes", "application/pdf")
    const result = validateFileUpload(ok, pdfRule)

    expect(result.isValid).toBe(true)
    expect(result.error).toBeUndefined()
  })

  test("rejects an executable/script file even when it is small", () => {
    const exe = makeFile("setup.exe", "MZ...", "application/octet-stream")
    const result = validateFileUpload(exe, pdfRule)

    expect(result.isValid).toBe(false)
    expect(result.error).toContain("exe")
    expect(result.error).toContain("not allowed")
  })

  test("matches MIME type restrictions when allowedTypes contains a mime type", () => {
    const mimeRule: FileValidationRule = {
      allowedTypes: ["application/pdf"],
      maxSize: 5 * 1024 * 1024,
      required: true,
    }
    const good = makeFile("doc.pdf", "pdf", "application/pdf")
    expect(validateFileUpload(good, mimeRule).isValid).toBe(true)

    const bad = makeFile("doc.pdf", "pdf", "application/octet-stream")
    const badResult = validateFileUpload(bad, mimeRule)
    expect(badResult.isValid).toBe(false)
  })
})
