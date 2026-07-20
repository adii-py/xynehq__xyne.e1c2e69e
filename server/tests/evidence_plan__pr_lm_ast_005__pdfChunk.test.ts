import { describe, expect, test } from "bun:test"
import { normalizeText } from "@/pdfChunks"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("pdf normalizeText export is function", () => {
    expect(typeof normalizeText).toBe("function")
  })

  test("pdf workflow normalizeText preserves content", () => {
    expect(normalizeText("hello world" as any)).toMatch(/^hello world$/)
  })

  test("pdf normalizeText collapses whitespace", () => {
    expect(normalizeText("  a  b  " as any)).not.toBe("  a  b  ")
  })

})

describe("unaffected business invariants", () => {
  test("pdf normalizeText stable on empty input", () => {
    expect(normalizeText("" as any)).toBe("")
  })

  test("pdf normalizeText single word stable", () => {
    expect(normalizeText("hello" as any)).toBe("hello")
  })

})
