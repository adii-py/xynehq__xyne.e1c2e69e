import { describe, expect, test } from "bun:test"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const { PgDialect } = await import("drizzle-orm/pg-core")
const { collections, collectionItems, users } = await import("@/db/schema")
const { getRecordBypath } = await import("@/db/knowledgeBase")

const dialect = new PgDialect()

function parseCondition(cond: unknown): Array<{ col: string; op: string; value: unknown }> {
  const q = (dialect as any).sqlToQuery(cond)
  const sql: string = q.typedSql ?? q.sql
  const params: unknown[] = q.params ?? []
  const predicates: Array<{ col: string; op: string; value: unknown }> = []
  for (const part of String(sql).split(/\s+and\s+/i)) {
    const eqMatch = part.match(/"([a-z_]+)"\s*=\s*\$(\d+)/)
    if (eqMatch) {
      predicates.push({ col: eqMatch[1], op: "=", value: params[Number(eqMatch[2]) - 1] })
      continue
    }
    const isNullMatch = part.match(/"([a-z_]+)"\s+is\s+null/)
    if (isNullMatch) predicates.push({ col: isNullMatch[1], op: "isNull", value: null })
  }
  return predicates
}

function rowMatches(row: Record<string, unknown>, cond: unknown): boolean {
  for (const p of parseCondition(cond)) {
    if (p.op === "=") {
      if (String(row[p.col] ?? "") !== String(p.value)) return false
    } else if (p.op === "isNull") {
      if (row[p.col] != null) return false
    }
  }
  return true
}

function createTrx(db: Record<string, Record<string, unknown>[]>) {
  return {
    select(proj: Record<string, { name: string }> | undefined) {
      return {
        from(tbl: unknown) {
          const tableName =
            tbl === users
              ? "users"
              : tbl === collections
                ? "collections"
                : tbl === collectionItems
                  ? "collection_items"
                  : null
          return {
            where(cond: unknown) {
              const source = tableName ? (db[tableName] ?? []) : []
              const rows = source
                .filter((r) => rowMatches(r, cond))
                .map((r) => {
                  if (!proj) return r
                  const out: Record<string, unknown> = {}
                  for (const key of Object.keys(proj)) out[key] = r[proj[key].name]
                  return out
                })
              const result: any = {
                then(resolve: (v: unknown) => void) {
                  resolve(rows)
                },
                limit() {
                  return Promise.resolve(rows)
                },
              }
              return result
            },
          }
        },
      }
    },
  }
}

const db = {
  users: [
    { id: 1, email: "alice@example.com", name: "Alice" },
    { id: 2, email: "bob@example.com", name: "Bob" },
  ],
  collections: [{ id: "coll-research", name: "research", owner_id: 1, deleted_at: null }],
  collection_items: [
    {
      collection_id: "coll-research",
      path: "/",
      name: "paper.pdf",
      deleted_at: null,
      vespa_doc_id: "doc-paper",
    },
    {
      collection_id: "coll-research",
      path: "/papers/2024/",
      name: "report.pdf",
      deleted_at: null,
      vespa_doc_id: "doc-report",
    },
  ],
}

describe("pathBasedRag path resolution", () => {
  test("owner's own collection item resolves to its vespa doc id", async () => {
    const trx = createTrx(db)
    const result = await getRecordBypath("research/paper.pdf", trx as any, "alice@example.com")
    expect(result).toBe("doc-paper")
  })

  test("items nested under directories are resolved correctly", async () => {
    const trx = createTrx(db)
    const result = await getRecordBypath(
      "/research/papers/2024/report.pdf",
      trx as any,
      "alice@example.com",
    )
    expect(result).toBe("doc-report")
  })

  test("a non-existent collection resolves to null", async () => {
    const trx = createTrx(db)
    const result = await getRecordBypath("missing/report.pdf", trx as any, "alice@example.com")
    expect(result).toBeNull()
  })
})
