import { describe, expect, test } from "bun:test"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

type ExecRow = {
  id: string
  userId: number
  workspaceId: number
  name: string
}

// Extract the column -> bound value predicates that a drizzle WHERE condition
// constrains on, so a mock trx can faithfully simulate SQL SELECT semantics.
function extractPreds(cond: unknown): Array<{ col: string; val: unknown }> {
  const preds: Array<{ col: string; val: unknown }> = []
  const collect = (c: any) => {
    for (const chunk of c?.queryChunks ?? []) {
      if (chunk == null) continue
      if (typeof chunk === "string") continue
      if (chunk.constructor?.name === "SQL") {
        collect(chunk)
        continue
      }
      if (chunk.name && chunk.table) {
        preds.push({ col: chunk.name, val: undefined })
      } else if (chunk.constructor?.name === "Param") {
        const last = preds[preds.length - 1]
        if (last && last.val === undefined) last.val = chunk.value
      }
    }
  }
  collect(cond)
  return preds
}

const rowMap = (r: ExecRow): Record<string, unknown> => ({
  id: r.id,
  user_id: r.userId,
  workspace_id: r.workspaceId,
})

function matches(cond: unknown, row: ExecRow): boolean {
  return extractPreds(cond).every((p) => rowMap(row)[p.col] === p.val)
}

function createLookupTrx(row: ExecRow) {
  return {
    select: () => ({
      from: () => ({
        where: (cond: unknown) => ({
          limit: () => (matches(cond, row) ? [row] : []),
        }),
      }),
    }),
  }
}

describe("getWorkflowExecutionById", () => {
  test("returns the execution for an id without needing owner scope", async () => {
    const { getWorkflowExecutionById } = await import("../db/workflow")
    const row: ExecRow = {
      id: "exec-1",
      userId: 5,
      workspaceId: 2,
      name: "Onboarding",
    }
    const trx = createLookupTrx(row) as any

    const result = await getWorkflowExecutionById(trx, "exec-1")

    expect(result).not.toBeNull()
    expect(result!.id).toBe("exec-1")
    expect(result!.name).toBe("Onboarding")
  })

  test("retrieves an execution owned by another user/workspace and exposes its owner", async () => {
    const { getWorkflowExecutionById } = await import("../db/workflow")
    const row: ExecRow = {
      id: "exec-5",
      userId: 99,
      workspaceId: 88,
      name: "Cross tenant",
    }
    const trx = createLookupTrx(row) as any

    const result = await getWorkflowExecutionById(trx, "exec-5")

    expect(result).not.toBeNull()
    expect(result!.userId).toBe(99)
    expect(result!.workspaceId).toBe(88)

    const missing = await getWorkflowExecutionById(trx, "no-such-id")
    expect(missing).toBeNull()
  })
})
