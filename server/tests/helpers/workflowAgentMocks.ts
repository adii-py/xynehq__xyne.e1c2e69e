import { mock } from "bun:test"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

// Shared logger mock so both held-out test files observe the same instance.
export const mockLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child() {
    return mockLogger
  },
}

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  getLoggerWithChild: () => () => mockLogger,
  Subsystem: { Server: "Server", Api: "Api", Db: "Db" },
}))

const state = {
  agentPermissions: [] as any[],
  agentOwnerRows: [] as any[],
  mockAgentRecord: null as any,
  stepTemplates: [] as any[],
  tools: [] as any[],
}

export function setAgentPermissions(rows: any[]) {
  state.agentPermissions = rows
}
export function setAgentOwnerRows(rows: any[]) {
  state.agentOwnerRows = rows
}
export function setMockAgentRecord(rec: any) {
  state.mockAgentRecord = rec
}
export function setStepTemplates(templates: any[]) {
  state.stepTemplates = templates
}
export function setTools(toolList: any[]) {
  state.tools = toolList
}

export const mockDb: any = {
  transaction: mock(async () => ({ id: 0 })),
  select: mock(() => ({
    from: mock(() => ({
      innerJoin: mock(() => ({
        where: mock(async () => state.agentPermissions),
      })),
      where: mock(() => ({
        limit: mock(async () => state.agentOwnerRows),
      })),
    })),
  })),
}

mock.module("@/db/client", () => ({ db: mockDb }))

export const mockInsertAgent = mock(async () => null)
export const mockGetAgentByExternalId = mock(async () => state.mockAgentRecord)

mock.module("@/db/agent", () => ({
  insertAgent: mockInsertAgent,
  getAgentByExternalId: mockGetAgentByExternalId,
  getAgentByExternalIdWithPermissionCheck: mock(async () => null),
  getAgentsByUserId: mock(async () => []),
  getAgentsAccessibleToUser: mock(async () => []),
  getAllAgents: mock(async () => []),
  updateAgentByExternalId: mock(async () => null),
  updateAgentByExternalIdWithPermissionCheck: mock(async () => null),
  deleteAgentByExternalId: mock(async () => null),
  deleteAgentByExternalIdWithPermissionCheck: mock(async () => null),
  removeAppIntegrationFromAllAgents: mock(async () => null),
  getAgentsByDataSourceId: mock(async () => []),
  cleanUpAgentDb: mock(async () => null),
  getAllPublicAgents: mock(async () => []),
  getAgentCollectionIds: mock(async () => []),
  getAgentCollections: mock(async () => []),
  getAgentsMadeByMe: mock(async () => []),
  getAgentsSharedToMe: mock(async () => []),
}))

export const mockGetWorkflowStepTemplates = mock(async () => state.stepTemplates)
mock.module("@/db/workflow", () => ({
  getWorkflowStepTemplatesByTemplateId: mockGetWorkflowStepTemplates,
}))

export const mockGetWorkflowToolsByIds = mock(async () => state.tools)
mock.module("@/db/workflowTool", () => ({
  getWorkflowToolsByIds: mockGetWorkflowToolsByIds,
}))

export function loadWorkflowAgentUtils() {
  return import("@/api/agent/workflowAgentUtils")
}
