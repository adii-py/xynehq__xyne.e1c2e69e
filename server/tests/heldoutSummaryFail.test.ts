import { describe, expect, mock, test } from "bun:test"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

type Row = Record<string, unknown> & { id: number }

// In-memory row store simulating the thread_summaries table.
const store: Row[] = []

function resetStore() {
  store.length = 0
}

// Extract { columnName: value } pairs from a drizzle WHERE condition.
function extractPairs(cond: unknown): Record<string, unknown> {
  const pairs: Record<string, unknown> = {}
  const walk = (c: any) => {
    if (!c) return
    if (Array.isArray(c)) {
      c.forEach(walk)
      return
    }
    if (typeof c !== "object") return
    if (c.queryChunks) {
      let col: any = null
      let paramVal: any = undefined
      for (const ch of c.queryChunks) {
        if (ch && typeof ch === "object" && ch.name && ch.table) col = ch
        if (
          ch &&
          typeof ch === "object" &&
          ch.constructor?.name === "Param" &&
          "value" in ch
        )
          paramVal = ch.value
      }
      if (col && paramVal !== undefined) pairs[col.name] = paramVal
      for (const ch of c.queryChunks) {
        if (ch && typeof ch === "object" && ch.queryChunks) walk(ch)
      }
    }
  }
  walk(cond)
  return pairs
}

function toRowKey(dbColumn: string): string {
  // snake_case DB column -> camelCase row property
  return dbColumn.replace(/_([a-z])/g, (_m, c) => c.toUpperCase())
}

function matches(row: Row, pairs: Record<string, unknown>): boolean {
  for (const [key, value] of Object.entries(pairs)) {
    if (row[toRowKey(key)] !== value) return false
  }
  return true
}

let nextId = 1

const mockDb = {
  update() {
    let tableName = ""
    let values: Record<string, unknown> = {}
    return {
      set(v: Record<string, unknown>) {
        values = v
        return this
      },
      where(cond: unknown) {
        const pairs = extractPairs(cond)
        const matched = store.filter((row) => matches(row, pairs))
        for (const row of matched) {
          Object.assign(row, values, { updatedAt: values.updatedAt ?? new Date() })
        }
        return {
          returning: async () => matched,
        }
      },
    }
  },
  insert() {
    let row: Row = { id: nextId++ }
    return {
      values(v: Record<string, unknown>) {
        row = { ...row, ...v, id: nextId++ }
        return this
      },
      onConflictDoNothing() {
        return this
      },
      returning: async () => {
        store.push(row)
        return [row]
      },
    }
  },
  select() {
    return {
      from() {
        return {
          where(cond: unknown) {
            const pairs = extractPairs(cond)
            const matched = store.filter((row) => matches(row, pairs))
            return {
              orderBy() {
                return Promise.resolve(matched)
              },
              then: (resolve: any) => resolve(matched),
            }
          },
        }
      },
    }
  },
}

mock.module("@/db/client", () => ({ db: mockDb }))

const { updateIndividualSummary } = await import("@/db/summaries")

describe("updateIndividualSummary (held-out failToPass)", () => {
  test("updates the comment row, not the thread row, for the same ticket+item", async () => {
    resetStore()
    store.push({
      id: 1,
      ticketId: "ticket-1",
      itemId: "x1",
      itemIndex: 0,
      itemText: "thread text",
      summaryText: null,
      totalItems: 2,
      summaryType: "thread",
      processingStatus: "pending",
      errorMessage: null,
    })
    store.push({
      id: 2,
      ticketId: "ticket-1",
      itemId: "x1",
      itemIndex: 1,
      itemText: "comment text",
      summaryText: null,
      totalItems: 2,
      summaryType: "comment",
      processingStatus: "pending",
      errorMessage: null,
    })

    const result = await updateIndividualSummary(
      "ticket-1",
      "x1",
      "comment",
      "generated summary",
      "completed",
    )

    // The updated row must be the comment summary.
    expect(result).toHaveLength(1)
    expect(result[0]?.summaryType).toBe("comment")
    expect(result[0]?.summaryText).toBe("generated summary")
    expect(result[0]?.processingStatus).toBe("completed")

    // The comment row must reflect the update, and the thread row untouched.
    const commentRow = store.find((r) => r.summaryType === "comment")
    expect(commentRow?.processingStatus).toBe("completed")
    expect(commentRow?.summaryText).toBe("generated summary")
    const threadRow = store.find((r) => r.summaryType === "thread")
    expect(threadRow?.processingStatus).toBe("pending")
    expect(threadRow?.summaryText).toBeNull()
  })

  test("empty error message is stored as null on failure", async () => {
    resetStore()
    store.push({
      id: 5,
      ticketId: "ticket-err",
      itemId: "i-err",
      itemIndex: 0,
      itemText: "text",
      summaryText: null,
      totalItems: 1,
      summaryType: "thread",
      processingStatus: "pending",
      errorMessage: null,
    })

    const result = await updateIndividualSummary(
      "ticket-err",
      "i-err",
      "thread",
      "",
      "failed",
      "",
    )

    expect(result).toHaveLength(1)
    const stored = store.find((r) => r.summaryType === "thread")
    // "" should be normalized to null (not left as an empty string).
    expect(stored?.errorMessage).toBeNull()
    expect(stored?.processingStatus).toBe("failed")
  })
})
