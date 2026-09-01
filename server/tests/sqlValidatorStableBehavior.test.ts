import { SQLValidator, validatePostgresQuery } from "@/lib/sqlValidator"
import { describe, expect, test } from "bun:test"

describe("SQLValidator stable validation behavior", () => {
  test("accepts a well-formed single-table query", () => {
    const validator = new SQLValidator({ allowedViewName: "transactions" })
    const res = validator.validateSQL("SELECT * FROM transactions")
    expect(res.isValid).toBe(true)
    expect(res.sanitizedSQL).toBe("SELECT * FROM transactions")
    expect(res.warnings).toEqual([])
  })

  test("rejects multiple statements in a single query", () => {
    const validator = new SQLValidator({ allowedViewName: "transactions" })
    const res = validator.validateSQL("SELECT 1; SELECT 2")
    expect(res.isValid).toBe(false)
    expect(res.error).toContain("Multiple statements not allowed")
  })

  test("rejects access to a table outside the allowed view", () => {
    const validator = new SQLValidator({ allowedViewName: "transactions" })
    const res = validator.validateSQL("SELECT * FROM orders")
    expect(res.isValid).toBe(false)
    expect(res.error).toContain("Access to table 'orders' is not allowed")
  })

  test("validatePostgresQuery accepts a two-table JOIN against the allowlist", () => {
    const res = validatePostgresQuery(
      "SELECT * FROM a JOIN b ON a.id = b.id",
      ["a", "b"],
    )
    expect(res.isValid).toBe(true)
    expect(res.sanitizedSQL).toContain("JOIN")
  })
})
