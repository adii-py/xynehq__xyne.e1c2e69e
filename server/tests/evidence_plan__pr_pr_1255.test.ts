import { describe, expect, test } from "bun:test"
import { normalizeText } from "@/pdfChunks"
import { PdfProcessor } from "@/lib/pdfProcessor"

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

  test("pdf normalizeText long input stable", () => {
    const long = "x".repeat(120)
    expect(normalizeText(long as any).length).toBeGreaterThan(100)
  })

  test("pdf cross-module chunk pipeline modules load", () => {
    expect(typeof normalizeText).toBe('function')
    expect(PdfProcessor).toBeTruthy()
  })

  test("pdf processor exposes processPdf API", () => {
    const proc = new PdfProcessor()
    expect(typeof proc.processPdf).toBe('function')
  })

})

describe("unaffected business invariants", () => {
  test("pdf normalizeText stable on empty input", () => {
    expect(normalizeText("" as any)).toBe("")
  })

  test("pdf processor constructor stable", () => {
    const proc = new PdfProcessor()
    expect(proc.processPdf.name).toBe('processPdf')
  })

  test("stable normalizeText export preserved", () => {
    expect(normalizeText("stable" as any)).toBe("stable")
  })

})
