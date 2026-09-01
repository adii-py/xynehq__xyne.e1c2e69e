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

function isSelected(cond: unknown, row: ExecRow): boolean {
  return extractPreds(cond).every((p) => rowMap(row)[p.col] === p.val)
}

function createListTrx(rows: ExecRow[]) {
  return {
    select: () => ({
      from: () => ({
        where: (cond: unknown) => ({
          orderBy: () => rows.filter((r) => isSelected(cond, r)),
        }),
      }),
    }),
  }
}

describe("getAllWorkflowExecutions", () => {
  test("returns all executions scoped to the given workspace and user", async () => {
    const { getAllWorkflowExecutions } = await import("../db/workflow")
    const rows: ExecRow[] = [
      { id: "e1", userId: 5, workspaceId: 2, name: "First" },
      { id: "e2", userId: 5, workspaceId: 2, name: "Second" },
    ]
    const trx = createListTrx(rows) as any

    const result = await getAllWorkflowExecutions(trx, 2, 5)

    expect(result.map((r) => r.id).sort()).toEqual(["e1", "e2"])
  })

  test("does not include executions from other workspaces or users", async () => {
    const { getAllWorkflowExecutions } = await import("../db/workflow")
    const rows: ExecRow[] = [
      { id: "e1", userId: 5, workspaceId: 2, name: "Mine" },
      { id: "e2", userId: 9, workspaceId: 7, name: "Other workspace" },
      { id: "e3", userId: 3, workspaceId: 2, name: "Other user same ws" },
    ]
    const trx = createListTrx(rows) as any

    const result = await getAllWorkflowExecutions(trx, 2, 5)

    expect(result.map((r) => r.id)).toEqual(["e1"])
  })
})
