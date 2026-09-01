import { describe, expect, test, mock, beforeEach } from "bun:test"

const getUserFromJWT = mock()
const getWorkflowTemplateByIdWithPermissionCheck = mock()
const getWorkflowStepTemplatesByTemplateId = mock()
const getWorkflowToolsByIds = mock()

mock.module("@/db/user", () => ({ getUserFromJWT }))
mock.module("@/db/workflow", () => ({
  getWorkflowTemplateByIdWithPermissionCheck,
  getWorkflowStepTemplatesByTemplateId,
}))
mock.module("@/db/workflowTool", () => ({ getWorkflowToolsByIds }))

import { GetWorkflowTemplateApi } from "@/api/workflow"

const WORKSPACE_ID = 100
const USER_ID = 5
const USER = { id: USER_ID, workspaceId: WORKSPACE_ID }

const TEMPLATE = {
  id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
  name: "Onboarding",
  workspaceId: WORKSPACE_ID,
  userId: USER_ID,
  isPublic: false,
  description: "A template",
  version: "1.0.0",
  status: "draft",
  config: {},
  rootWorkflowStepTemplateId: null,
  createdAt: new Date("2024-01-01T00:00:00Z"),
  updatedAt: new Date("2024-01-01T00:00:00Z"),
}

function makeContext(templateId: string) {
  return {
    req: { param: () => templateId },
    get: () => ({ sub: "owner@example.com", workspaceId: String(WORKSPACE_ID) }),
    json: (data: unknown) => ({ status: 200, data }),
  } as any
}

beforeEach(() => {
  getUserFromJWT.mockReset()
  getUserFromJWT.mockImplementation(async () => USER)
  getWorkflowTemplateByIdWithPermissionCheck.mockReset()
  getWorkflowStepTemplatesByTemplateId.mockReset()
  getWorkflowToolsByIds.mockReset()
})

describe("GetWorkflowTemplateApi", () => {
  test("uses the caller's workspace id and user id when checking template permissions", async () => {
    getWorkflowTemplateByIdWithPermissionCheck.mockImplementation(
      async (_db: unknown, _id: string, workspaceId: number, userId: number) => {
        if (workspaceId === WORKSPACE_ID && userId === USER_ID) return TEMPLATE
        return null
      },
    )
    getWorkflowStepTemplatesByTemplateId.mockImplementation(async () => [])
    getWorkflowToolsByIds.mockImplementation(async () => [])

    const res = await GetWorkflowTemplateApi(makeContext(TEMPLATE.id))
    expect(res.status).toBe(200)
    expect(res.data.success).toBe(true)
    expect(res.data.data.name).toBe("Onboarding")
  })

  test("keeps steps that are marked inactive in the response", async () => {
    getWorkflowTemplateByIdWithPermissionCheck.mockImplementation(async () => TEMPLATE)
    const steps = [
      {
        id: "11111111-2222-4333-8444-555555555555",
        prevStepIds: [],
        nextStepIds: [],
        toolIds: ["tool-a"],
        isActive: false,
      },
      {
        id: "22222222-3333-4444-8555-666666666666",
        prevStepIds: [],
        nextStepIds: [],
        toolIds: ["tool-b"],
      },
    ]
    getWorkflowStepTemplatesByTemplateId.mockImplementation(async () => steps)
    getWorkflowToolsByIds.mockImplementation(async () => [])

    const res = await GetWorkflowTemplateApi(makeContext(TEMPLATE.id))
    const returned = res.data.data.steps
    expect(returned).toHaveLength(2)
    expect(returned.some((s: any) => s.isActive === false)).toBe(true)
  })

  test("passes the full tool id list, without deduplication, to the tools lookup", async () => {
    getWorkflowTemplateByIdWithPermissionCheck.mockImplementation(async () => TEMPLATE)
    const steps = [
      {
        id: "11111111-2222-4333-8444-555555555555",
        prevStepIds: [],
        nextStepIds: [],
        toolIds: ["tool-a", "tool-a"],
      },
      {
        id: "22222222-3333-4444-8555-666666666666",
        prevStepIds: [],
        nextStepIds: [],
        toolIds: ["tool-b"],
      },
    ]
    getWorkflowStepTemplatesByTemplateId.mockImplementation(async () => steps)
    getWorkflowToolsByIds.mockImplementation(async () => [])

    await GetWorkflowTemplateApi(makeContext(TEMPLATE.id))
    const idsArg: string[] | undefined = getWorkflowToolsByIds.mock.calls[0]?.[1]
    expect(idsArg).toEqual(["tool-a", "tool-a", "tool-b"])
  })
})
