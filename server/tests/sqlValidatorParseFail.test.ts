import { SQLValidator, validateSQLQuery } from "@/lib/sqlValidator"
import { describe, expect, test } from "bun:test"

describe("SQLValidator parse failure handling", () => {
  const validator = new SQLValidator({ allowedViewName: "transactions" })

  test("rejects SQL with a mistyped keyword as invalid", () => {
    const res = validator.validateSQL("SELEC * FROM transactions")
    expect(res.isValid).toBe(false)
    expect(res.error).toContain("Failed to parse SQL syntax")
  })

  test("rejects SQL with an unterminated string as invalid", () => {
    const res = validator.validateSQL("SELECT * FROM transactions WHERE merchant = 'acme")
    expect(res.isValid).toBe(false)
    expect(res.error).toContain("Failed to parse SQL syntax")
  })

  test("rejects incomplete SQL (missing FROM clause) via the convenience helper", () => {
    const res = validateSQLQuery("SELECT * FROM", "transactions")
    expect(res.isValid).toBe(false)
    expect(res.error).toContain("Failed to parse SQL syntax")
  })
})
