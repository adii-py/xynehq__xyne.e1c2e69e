import { describe, expect, test } from "bun:test"
import { ToolExecutionStatus } from "../types/workflowTypes"
import type { SelectToolExecution } from "../db/schema"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const DRIZZLE_TABLE_NAME = Symbol.for("drizzle:Name")

function getTableName(table: unknown): string | undefined {
  if (!table || typeof table !== "object") return undefined
  return (table as Record<symbol, string | undefined>)[DRIZZLE_TABLE_NAME]
}

const baseExecution = (overrides: Partial<SelectToolExecution> = {}): SelectToolExecution => ({
  id: "11111111-1111-4111-8111-111111111111",
  workflowToolId: "33333333-3333-4333-8333-333333333333",
  workflowExecutionId: "44444444-4444-4444-8444-444444444444",
  status: ToolExecutionStatus.PENDING,
  result: null,
  startedAt: null,
  completedAt: null,
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2025-01-01T00:00:00.000Z"),
  ...overrides,
})

interface MockTrxConfig {
  selectResults?: SelectToolExecution[]
  selectNone?: boolean
  updateResult?: SelectToolExecution | null
}

function createMockTrx(config: MockTrxConfig = {}) {
  const trx = {
    select() {
      return {
        from() {
          return {
            where: async () => (config.selectNone ? [] : (config.selectResults ?? [])),
            limit() {
              return {
                where: async () =>
                  config.selectNone ? [] : (config.selectResults ?? []),
              }
            },
          }
        },
      }
    },
    insert() {
      return {
        values: () => ({
          returning: async () => config.selectResults ?? [baseExecution()],
        }),
      }
    },
    update(table: unknown) {
      const tableName = getTableName(table)
      return {
        set() {
          return {
            where() {
              return {
                returning: async () =>
                  tableName === "tool_execution" && config.updateResult
                    ? [config.updateResult]
                    : [],
              }
            },
          }
        },
      }
    },
  }
  return trx as any
}

describe("getToolExecutionsByTool", () => {
  test("returns the recorded executions for the workflow tool", async () => {
    const executions = [
      baseExecution({ id: "11111111-1111-4111-8111-111111111111" }),
      baseExecution({ id: "22222222-2222-4222-8222-222222222222", status: ToolExecutionStatus.COMPLETED }),
    ]
    const trx = createMockTrx({ selectResults: executions })
    const { getToolExecutionsByTool } = await import(
      `../db/workflowTool.ts?repairList=${Date.now()}`
    )

    const result = await getToolExecutionsByTool(trx, "33333333-3333-4333-8333-333333333333")

    expect(Array.isArray(result)).toBe(true)
    expect(result).toHaveLength(2)
    expect(result.map((e: SelectToolExecution) => e.id)).toEqual(["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"])
  })

  test("returns an empty array when the tool has no executions", async () => {
    const trx = createMockTrx({ selectNone: true })
    const { getToolExecutionsByTool } = await import(
      `../db/workflowTool.ts?repairListEmpty=${Date.now()}`
    )

    const result = await getToolExecutionsByTool(trx, "55555555-5555-4555-8555-555555555555")

    expect(result).toEqual([])
  })
})

describe("updateToolExecution", () => {
  test("returns the updated execution record", async () => {
    const updated = baseExecution({
      id: "11111111-1111-4111-8111-111111111111",
      status: ToolExecutionStatus.COMPLETED,
      result: { ok: true },
    })
    const trx = createMockTrx({ updateResult: updated })
    const { updateToolExecution } = await import(
      `../db/workflowTool.ts?repairUpdate=${Date.now()}`
    )

    const result = await updateToolExecution(trx, "11111111-1111-4111-8111-111111111111", {
      status: ToolExecutionStatus.COMPLETED,
      result: { ok: true },
    })

    expect(result).not.toBeNull()
    expect(result).toMatchObject({
      id: "11111111-1111-4111-8111-111111111111",
      status: ToolExecutionStatus.COMPLETED,
      result: { ok: true },
    })
  })

  test("returns null when updating a non-existent execution", async () => {
    const trx = createMockTrx({ updateResult: null })
    const { updateToolExecution } = await import(
      `../db/workflowTool.ts?repairUpdateNull=${Date.now()}`
    )

    const result = await updateToolExecution(trx, "66666666-6666-4666-8666-666666666666", {
      status: ToolExecutionStatus.FAILED,
    })

    expect(result).toBeNull()
  })
})
