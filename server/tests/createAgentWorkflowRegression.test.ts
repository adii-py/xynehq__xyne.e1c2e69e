import { describe, expect, test, beforeEach, afterEach } from "bun:test"
import {
  mockLogger,
  mockDb,
  mockGetAgentByExternalId,
  mockGetWorkflowStepTemplates,
  mockGetWorkflowToolsByIds,
  setAgentPermissions,
  setAgentOwnerRows,
  setMockAgentRecord,
  setStepTemplates,
  setTools,
  loadWorkflowAgentUtils,
} from "./helpers/workflowAgentMocks"

const { createAgentForWorkflow, hasUnauthorizedAgent } =
  await loadWorkflowAgentUtils()

const validPayload = {
  name: "Regression Agent",
  description: "created through workflow",
  prompt: "be helpful",
  model: "gpt-4",
}

function aiAgentTool(toolId: string, agentId: string) {
  return {
    id: toolId,
    type: "ai_agent",
    config: { isExistingAgent: true, agentId },
  }
}

describe("createAgentForWorkflow successful creation", () => {
  test("returns the agent created inside the transaction", async () => {
    mockDb.transaction.mockImplementation(async (cb: any) => cb({}))

    const result = await createAgentForWorkflow(validPayload, 7, 42)
    expect(result).toBeDefined()
    expect(mockDb.transaction).toHaveBeenCalled()
  })
})

describe("hasUnauthorizedAgent (adjacent stable behavior)", () => {
  beforeEach(() => {
    setAgentPermissions([])
    setAgentOwnerRows([])
    setMockAgentRecord(null)
    setStepTemplates([])
    setTools([])
    mockGetAgentByExternalId.mockClear()
    mockGetWorkflowStepTemplates.mockClear()
    mockGetWorkflowToolsByIds.mockClear()
    mockDb.select.mockClear()
    mockLogger.error.mockClear()
  })
  afterEach(() => {
    mockDb.transaction.mockImplementation(async () => ({ id: 0 }))
  })

  test("returns no unauthorized agents when the workflow has no step templates", async () => {
    setStepTemplates([])
    const result = await hasUnauthorizedAgent("tpl-1", ["a@x.com"], 42)
    expect(result).toEqual({ hasUnauthorized: false, unauthorizedAgents: [] })
  })

  test("returns no unauthorized agents when every workflow user has agent access", async () => {
    setStepTemplates([{ toolIds: ["tool-1"] }])
    setTools([aiAgentTool("tool-1", "agent-a")])
    setMockAgentRecord({
      id: 5,
      externalId: "agent-a",
      name: "Agent A",
      isPublic: false,
      userId: 1,
    })
    setAgentOwnerRows([{ email: "owner@x.com" }])
    setAgentPermissions([{ role: "editor", userEmail: "member@x.com" }])

    const result = await hasUnauthorizedAgent(
      "tpl-1",
      ["owner@x.com", "member@x.com"],
      42,
    )
    expect(result).toEqual({ hasUnauthorized: false, unauthorizedAgents: [] })
  })

  test("flags agents missing access for some workflow users", async () => {
    setStepTemplates([{ toolIds: ["tool-1"] }])
    setTools([aiAgentTool("tool-1", "agent-a")])
    setMockAgentRecord({
      id: 5,
      externalId: "agent-a",
      name: "Agent A",
      isPublic: false,
      userId: 1,
    })
    setAgentOwnerRows([{ email: "owner@x.com" }])
    setAgentPermissions([])

    const result = await hasUnauthorizedAgent(
      "tpl-1",
      ["owner@x.com", "stranger@x.com"],
      42,
    )
    expect(result.hasUnauthorized).toBe(true)
    expect(result.unauthorizedAgents).toHaveLength(1)
    expect(result.unauthorizedAgents[0].agentId).toBe("agent-a")
    expect(result.unauthorizedAgents[0].missingUserEmails).toEqual([
      "stranger@x.com",
    ])
  })

  test("skips public agents during the authorization check", async () => {
    setStepTemplates([{ toolIds: ["tool-1"] }])
    setTools([aiAgentTool("tool-1", "agent-a")])
    setMockAgentRecord({
      id: 5,
      externalId: "agent-a",
      name: "Agent A",
      isPublic: true,
      userId: 1,
    })
    setAgentOwnerRows([])
    setAgentPermissions([])

    const result = await hasUnauthorizedAgent("tpl-1", ["stranger@x.com"], 42)
    expect(result).toEqual({ hasUnauthorized: false, unauthorizedAgents: [] })
  })
})
