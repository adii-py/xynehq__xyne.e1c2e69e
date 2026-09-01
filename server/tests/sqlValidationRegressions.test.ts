import { describe, expect, test } from "bun:test"
import { validatePostgresQuery, validateSQLQuery } from "@/lib/sqlValidator"

// Adjacent stable behavior: even while a single trailing semicolon is now
// tolerated, the validator must still reject genuinely unsafe/multiple SQL.
describe("SQL validator still rejects unsafe and multi-statement SQL", () => {
  test("multiple statements separated by a semicolon are rejected", () => {
    const result = validatePostgresQuery(
      "SELECT id FROM complaints; SELECT * FROM complaints;",
      ["complaints"],
    )
    expect(result.isValid).toBe(false)
    expect(result.error).toContain("Multiple statements")
  })

  test("access to a table outside the allowlist is rejected", () => {
    const result = validatePostgresQuery(
      "SELECT * FROM secret_table",
      ["complaints"],
    )
    expect(result.isValid).toBe(false)
    expect(result.error).toContain("not allowed")
  })

  test("non-SELECT statements are rejected", () => {
    const result = validatePostgresQuery(
      "DROP TABLE complaints",
      ["complaints"],
    )
    expect(result.isValid).toBe(false)
    expect(result.error).toContain("not allowed")
  })

  test("a plain single SELECT without a semicolon is still accepted", () => {
    const result = validateSQLQuery(
      "SELECT id, status FROM complaints",
      "complaints",
    )
    expect(result.isValid).toBe(true)
  })
})
