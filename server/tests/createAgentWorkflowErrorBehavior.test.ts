import { describe, expect, test, beforeEach } from "bun:test"
import {
  mockLogger,
  mockDb,
  loadWorkflowAgentUtils,
} from "./helpers/workflowAgentMocks"

const { createAgentForWorkflow } = await loadWorkflowAgentUtils()

const validPayload = {
  name: "Behavioral Agent",
  description: "created through workflow",
  prompt: "be helpful",
  model: "gpt-4",
}

describe("createAgentForWorkflow error handling", () => {
  beforeEach(() => {
    mockLogger.error.mockClear()
    mockDb.transaction.mockClear()
  })

  test("does not log when the DB transaction fails with a non-Zod error", async () => {
    mockDb.transaction.mockImplementation(async () => {
      throw new Error("db timeout while inserting agent")
    })

    await expect(
      createAgentForWorkflow(validPayload, 7, 42),
    ).rejects.toThrow("Failed to create agent: db timeout while inserting agent")

    // The fix stops spurious error logging on create failures. On the buggy
    // tree this error is logged before the wrapped error is re-thrown.
    expect(mockLogger.error).not.toHaveBeenCalled()
  })

  test("does not log when the payload fails validation (ZodError is re-thrown as-is)", async () => {
    const invalidPayload = { ...validPayload, model: "" }

    await expect(
      createAgentForWorkflow(invalidPayload, 7, 42),
    ).rejects.toBeDefined()

    expect(mockLogger.error).not.toHaveBeenCalled()
  })
})
