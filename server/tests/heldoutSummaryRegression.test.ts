import { describe, expect, mock, test } from "bun:test"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

type Row = Record<string, unknown> & { id: number }

const store: Row[] = []
let nextId = 1

function resetStore() {
  store.length = 0
}

function toRowKey(dbColumn: string): string {
  return dbColumn.replace(/_([a-z])/g, (_m, c) => c.toUpperCase())
}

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

function matches(row: Row, pairs: Record<string, unknown>): boolean {
  for (const [key, value] of Object.entries(pairs)) {
    if (row[toRowKey(key)] !== value) return false
  }
  return true
}

// insertOne tracks insert calls for inspection.
const insertCalls: Array<Record<string, unknown>> = []
function resetCalls() {
  insertCalls.length = 0
}

const mockDb = {
  insert() {
    let row: Row = { id: 0 }
    return {
      values(v: Record<string, unknown>) {
        row = { ...v, id: nextId++ }
        insertCalls.push({ ...v })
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
  update() {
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

const { insertIndividualSummary, getCompletedCount } = await import(
  "@/db/summaries"
)

describe("individual summary helpers (held-out passToPass)", () => {
  test("insertIndividualSummary records a pending summary row", async () => {
    resetStore()
    resetCalls()
    const rows = await insertIndividualSummary({
      ticketId: "ticket-9",
      itemId: "item-9",
      itemIndex: 2,
      itemText: "some content",
      totalItems: 3,
      summaryType: "thread",
    })

    expect(rows).toHaveLength(1)
    expect(rows[0]?.ticketId).toBe("ticket-9")
    expect(rows[0]?.itemId).toBe("item-9")
    expect(rows[0]?.itemIndex).toBe(2)
    expect(rows[0]?.summaryType).toBe("thread")
    expect(rows[0]?.processingStatus).toBe("pending")
    expect(rows[0]?.summaryText).toBeNull()

    // Verify the insert payload carried the caller's data.
    expect(insertCalls).toHaveLength(1)
    expect(insertCalls[0]).toMatchObject({
      ticketId: "ticket-9",
      itemId: "item-9",
      itemIndex: 2,
      summaryType: "thread",
      processingStatus: "pending",
    })
  })

  test("getCompletedCount tallies completed rows for a ticket+type", async () => {
    resetStore()
    store.push(
      {
        id: 1,
        ticketId: "ticket-c",
        itemId: "t1",
        itemIndex: 0,
        itemText: "a",
        summaryText: "s1",
        totalItems: 3,
        summaryType: "thread",
        processingStatus: "completed",
        errorMessage: null,
      },
      {
        id: 2,
        ticketId: "ticket-c",
        itemId: "t2",
        itemIndex: 1,
        itemText: "b",
        summaryText: null,
        totalItems: 3,
        summaryType: "thread",
        processingStatus: "pending",
        errorMessage: null,
      },
      {
        id: 3,
        ticketId: "ticket-c",
        itemId: "t3",
        itemIndex: 2,
        itemText: "c",
        summaryText: "s3",
        totalItems: 3,
        summaryType: "thread",
        processingStatus: "completed",
        errorMessage: null,
      },
      {
        id: 4,
        ticketId: "ticket-c",
        itemId: "c1",
        itemIndex: 0,
        itemText: "d",
        summaryText: "sc",
        totalItems: 1,
        summaryType: "comment",
        processingStatus: "completed",
        errorMessage: null,
      },
    )

    const { completed, total } = await getCompletedCount("ticket-c", "thread")

    // Only thread rows counted; total reflects the stored totalItems.
    expect(completed).toBe(2)
    expect(total).toBe(3)
  })
})
