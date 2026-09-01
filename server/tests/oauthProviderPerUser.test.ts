import { describe, expect, test } from "bun:test"
import { Apps } from "@/search/types"

// The schema module reads these at import time, so seed them before loading the
// db layer (the repo's existing tests follow the same pattern).
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const { getOAuthProvider } = await import("@/db/oauthProvider")

// A minimal, behaviour-oriented in-memory stand-in for a drizzle Postgres
// client. It inspects the WHERE conditions that the helper builds and filters
// the fake provider rows accordingly, so tests exercise the real helper logic
// (which rows are selected for a given user+app) rather than a fake driver.
function isSqlCond(ch: any): boolean {
  return !!ch && typeof ch === "object" && Array.isArray(ch.queryChunks)
}
function isColumn(ch: any): boolean {
  return (
    !!ch && typeof ch === "object" && typeof ch.name === "string" && !!ch.table
  )
}
function isParam(ch: any): boolean {
  return !!ch && typeof ch === "object" && ch.constructor?.name === "Param"
}
function isStringChunk(ch: any): boolean {
  return (
    !!ch && typeof ch === "object" && ch.constructor?.name === "StringChunk"
  )
}

// Builds a predicate from a drizzle SQL condition object by walking its chunk
// tree. Handles flat equality conditions and `and(...)` compositions.
function chunksToPredicate(chunks: any[]): (row: any) => boolean {
  const pieces: Array<{ pred: (r: any) => boolean; op: "and" | "or" }> = []
  let pendingOp: "and" | "or" = "and"
  let currentCol: string | null = null

  for (const ch of chunks) {
    if (isSqlCond(ch)) {
      pieces.push({ pred: chunksToPredicate(ch.queryChunks), op: pendingOp })
      currentCol = null
    } else if (isStringChunk(ch)) {
      const s = String(ch.value).trim()
      if (s === "and") pendingOp = "and"
      else if (s === "or") pendingOp = "or"
      else if (s === "(" || s === ")" || s === "") {
        // grouping / empty chunk: no-op
      } else {
        // operator text (e.g. " = "): ignored, column already captured
      }
    } else if (isColumn(ch)) {
      currentCol = ch.name
    } else if (isParam(ch)) {
      if (currentCol) {
        const col = currentCol
        const value = ch.value
        pieces.push({ pred: (row) => row[col] === value, op: pendingOp })
        currentCol = null
      }
    }
  }

  return (row) => {
    let result: boolean | null = null
    for (const p of pieces) {
      if (result === null) {
        result = p.pred(row)
      } else if (p.op === "and") {
        result = result && p.pred(row)
      } else {
        result = result || p.pred(row)
      }
    }
    return result ?? true
  }
}

// Turns one or more WHERE conditions (a single `and(...)` composition OR
// multiple separate conditions) into a single predicate on a fake row.
function wherePredicate(conds: any[]): (row: any) => boolean {
  const preds = conds.map((c) => chunksToPredicate(c?.queryChunks ?? []))
  if (preds.length === 0) return () => true
  return (row) => preds.every((p) => p(row))
}

function makeProviderDb(rows: any[]) {
  return {
    select: () => ({
      from: () => ({
        where: (...conds: any[]) => {
          const pred = wherePredicate(conds)
          return {
            limit: (n: number) =>
              Promise.resolve(rows.filter(pred).slice(0, n)),
          }
        },
      }),
    }),
  }
}

describe("getOAuthProvider - per user scoping", () => {
  test("returns the provider belonging to the requesting user for the app", async () => {
    // Two users both have a Gmail provider; user 101's must be returned.
    const rows = [
      { id: 1, user_id: 102, app_type: Apps.Gmail, client_id: "user-b-client" },
      { id: 2, user_id: 101, app_type: Apps.Gmail, client_id: "user-a-client" },
    ]
    const db = makeProviderDb(rows) as any

    const provider = await getOAuthProvider(db, 101, Apps.Gmail)

    expect(provider.user_id).toBe(101)
    expect(provider.client_id).toBe("user-a-client")
    expect(provider.id).toBe(2)
  })

  test("returns the provider for the requested user+app combination", async () => {
    // User 101 has both a Gmail and a Google Drive provider; another user's
    // Drive provider must not be returned for user 101.
    const rows = [
      { id: 1, user_id: 101, app_type: Apps.Gmail, client_id: "gmail-101" },
      { id: 2, user_id: 102, app_type: Apps.GoogleDrive, client_id: "drive-102" },
      { id: 3, user_id: 101, app_type: Apps.GoogleDrive, client_id: "drive-101" },
    ]
    const db = makeProviderDb(rows) as any

    const provider = await getOAuthProvider(db, 101, Apps.GoogleDrive)

    expect(provider.client_id).toBe("drive-101")
    expect(provider.user_id).toBe(101)
    expect(provider.app_type).toBe(Apps.GoogleDrive)
  })
})
