import { describe, expect, test } from "bun:test"
import { validatePostgresQuery, validateSQLQuery } from "@/lib/sqlValidator"

// A single SQL statement that ends with a trailing semicolon must be accepted
// as valid (the semicolon is a statement terminator, not a second statement).
describe("SQL validator accepts a single statement with a trailing semicolon", () => {
  test("multi-table validator accepts a trailing-semicolon SELECT", () => {
    const result = validatePostgresQuery(
      "SELECT id, status FROM complaints;",
      ["complaints"],
    )
    expect(result.isValid).toBe(true)
  })

  test("single-table validator accepts a trailing-semicolon SELECT", () => {
    const result = validateSQLQuery(
      "SELECT id FROM complaints;",
      "complaints",
    )
    expect(result.isValid).toBe(true)
  })

  test("trailing-semicolon query with Postgres syntax is accepted", () => {
    const result = validatePostgresQuery(
      "SELECT c.id, c.title FROM complaints c WHERE c.title ILIKE '%refund%' LIMIT 100;",
      ["complaints"],
    )
    expect(result.isValid).toBe(true)
  })
})
