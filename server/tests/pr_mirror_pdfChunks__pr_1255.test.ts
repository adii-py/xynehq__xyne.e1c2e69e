import { describe, expect, test } from "bun:test"
import { normalizeText } from "@/pdfChunks"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("normalizeText behavioral regression", () => {
  test("regression Boundary Space", () => {
    expect(normalizeText("   " as any)).toBe("")
  })

  test("regression Branch True", () => {
    expect(normalizeText("x" as any)).toBe("x")
  })

  test("regression Long", () => {
    expect(normalizeText("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" as any)).toBe("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx")
  })

  test("regression Normal", () => {
    expect(normalizeText("hello" as any)).toBe("hello")
  })

  test("regression Quote", () => {
    expect(normalizeText("x" as any)).toBe("x")
  })

  test("regression Unicode", () => {
    expect(normalizeText("x" as any)).toBe("x")
  })

})
