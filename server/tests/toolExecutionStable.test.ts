import { describe, expect, test } from "bun:test"
import { ToolExecutionStatus } from "../types/workflowTypes"
import type { SelectToolExecution } from "../db/schema"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const baseExecution = (overrides: Partial<SelectToolExecution> = {}): SelectToolExecution => ({
  id: "77777777-7777-4777-8777-777777777777",
  workflowToolId: "88888888-8888-4888-8888-888888888888",
  workflowExecutionId: "99999999-9999-4999-8999-999999999999",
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
}

function createMockTrx(config: MockTrxConfig = {}) {
  const trx = {
    select() {
      return {
        from() {
          return {
            where: () => {
              const arr = config.selectNone ? [] : (config.selectResults ?? [])
              ;(arr as any).limit = async () => arr
              return arr
            },
          }
        },
      }
    },
  }
  return trx as any
}

describe("createToolExecution", () => {
  test("returns the created execution record", async () => {
    const created = baseExecution({ id: "aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaaa" })
    const trx = {
      insert() {
        return {
          values: () => ({
            returning: async () => [created],
          }),
        }
      },
    } as any
    const { createToolExecution } = await import(
      `../db/workflowTool.ts?stableCreate=${Date.now()}`
    )

    const result = await createToolExecution(trx, {
      workflowToolId: "88888888-8888-4888-8888-888888888888",
      workflowExecutionId: "99999999-9999-4999-8999-999999999999",
    })

    expect(result).toMatchObject({
      id: "aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      workflowToolId: "88888888-8888-4888-8888-888888888888",
      status: ToolExecutionStatus.PENDING,
    })
  })
})

describe("getToolExecutionById", () => {
  test("returns the execution when found", async () => {
    const execution = baseExecution({ id: "77777777-7777-4777-8777-777777777777" })
    const trx = createMockTrx({ selectResults: [execution] })
    const { getToolExecutionById } = await import(
      `../db/workflowTool.ts?stableGet=${Date.now()}`
    )

    const result = await getToolExecutionById(trx, "77777777-7777-4777-8777-777777777777")

    expect(result).toMatchObject({ id: "77777777-7777-4777-8777-777777777777", workflowToolId: "88888888-8888-4888-8888-888888888888" })
  })

  test("returns null when the execution is not found", async () => {
    const trx = createMockTrx({ selectNone: true })
    const { getToolExecutionById } = await import(
      `../db/workflowTool.ts?stableGetNull=${Date.now()}`
    )

    const result = await getToolExecutionById(trx, "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb")

    expect(result).toBeNull()
  })
})
