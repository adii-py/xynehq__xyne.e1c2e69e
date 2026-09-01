import { describe, expect, test } from "bun:test"
import { validatePostgresQuery, validateSQLQuery } from "@/lib/sqlValidator"

describe("SQL validation guards (stable behavior)", () => {
  test("Postgres queries referencing tables outside the allowlist are rejected", () => {
    const res = validatePostgresQuery(
      "SELECT * FROM secrets WHERE id = 1",
      ["customers"],
    )
    expect(res.isValid).toBe(false)
    expect(res.error).toContain("not allowed")
  })

  test("Postgres queries containing multiple statements are rejected", () => {
    const res = validatePostgresQuery(
      "SELECT * FROM customers; DROP TABLE customers",
      ["customers"],
    )
    expect(res.isValid).toBe(false)
    expect(res.error).toContain("Multiple statements")
  })

  test("uncontrolled cartesian products across multiple tables are rejected", () => {
    const res = validatePostgresQuery(
      "SELECT * FROM sales, customers",
      ["sales", "customers"],
    )
    expect(res.isValid).toBe(false)
    expect(res.error).toContain("cartesian")
  })

  test("joins of allowlisted tables are accepted", () => {
    const res = validatePostgresQuery(
      "SELECT sales.id, customers.name FROM sales JOIN customers ON sales.cust_id = customers.id",
      ["sales", "customers"],
    )
    expect(res.isValid).toBe(true)
  })

  test("DuckDB view selects are accepted", () => {
    const res = validateSQLQuery("SELECT * FROM orders_view WHERE amount > 100", "orders_view")
    expect(res.isValid).toBe(true)
    expect(res.sanitizedSQL).toContain("amount > 100")
  })

  test("DuckDB subqueries escaping the allowed view are rejected", () => {
    const res = validateSQLQuery(
      "SELECT * FROM (SELECT * FROM users) t",
      "orders_view",
    )
    expect(res.isValid).toBe(false)
    expect(res.error).toContain("not allowed")
  })
})
