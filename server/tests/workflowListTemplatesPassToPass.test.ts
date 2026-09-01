import { describe, expect, test, mock, beforeEach } from "bun:test"

const getUserFromJWT = mock()
const getUserMetaData = mock()
const getAccessibleWorkflowTemplatesWithRole = mock()
const getWorkflowStepTemplatesByTemplateId = mock()
const getWorkflowToolsByIds = mock()

mock.module("@/db/user", () => ({ getUserFromJWT, getUserMetaData }))
mock.module("@/db/workflow", () => ({
  getAccessibleWorkflowTemplatesWithRole,
  getWorkflowStepTemplatesByTemplateId,
}))
mock.module("@/db/workflowTool", () => ({ getWorkflowToolsByIds }))

import { ListWorkflowTemplatesApi } from "@/api/workflow"

const WORKSPACE_ID = 100
const USER_ID = 5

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

function makeContext() {
  return {
    req: { param: () => "" },
    get: () => ({ sub: "owner@example.com", workspaceId: String(WORKSPACE_ID) }),
    json: (data: unknown) => ({ status: 200, data }),
  } as any
}

beforeEach(() => {
  getUserFromJWT.mockReset()
  getUserFromJWT.mockImplementation(async () => ({ id: USER_ID, workspaceId: WORKSPACE_ID }))
  getUserMetaData.mockReset()
  getAccessibleWorkflowTemplatesWithRole.mockReset()
  getWorkflowStepTemplatesByTemplateId.mockReset()
  getWorkflowToolsByIds.mockReset()
})

describe("ListWorkflowTemplatesApi", () => {
  test("returns each template with its role and shared-user metadata for shared templates", async () => {
    const sharedMeta = { id: USER_ID, email: "owner@example.com", name: "Owner" }
    getAccessibleWorkflowTemplatesWithRole.mockImplementation(async () => [
      { ...TEMPLATE, role: "shared" },
      { ...TEMPLATE, id: "b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11", role: "owner" },
    ])
    getUserMetaData.mockImplementation(async () => sharedMeta)
    getWorkflowStepTemplatesByTemplateId.mockImplementation(async () => [])
    getWorkflowToolsByIds.mockImplementation(async () => [])

    const res = await ListWorkflowTemplatesApi(makeContext())
    expect(res.data.data).toHaveLength(2)
    expect(res.data.data[0].role).toBe("shared")
    expect(res.data.data[0].SharedUserMetadata).toEqual(sharedMeta)
    expect(res.data.data[1].role).toBe("owner")
    expect(res.data.data[1].SharedUserMetadata).toBeNull()
  })

  test("returns the root step with its associated tool", async () => {
    const rootStep = {
      id: "11111111-2222-4333-8444-555555555555",
      workflowTemplateId: TEMPLATE.id,
      name: "Root Step",
      description: "",
      type: "automated",
      timeEstimate: 0,
      metadata: {},
      prevStepIds: [],
      nextStepIds: [],
      toolIds: ["tool-1"],
    }
    const tool = {
      id: "tool-1",
      workspaceId: WORKSPACE_ID,
      userId: USER_ID,
      type: "webhook",
      value: { url: "http://example.com/hook" },
      config: {},
      createdAt: new Date("2024-01-01T00:00:00Z"),
      updatedAt: new Date("2024-01-01T00:00:00Z"),
    }
    getAccessibleWorkflowTemplatesWithRole.mockImplementation(async () => [
      { ...TEMPLATE, role: "owner", rootWorkflowStepTemplateId: rootStep.id },
    ])
    getWorkflowStepTemplatesByTemplateId.mockImplementation(async () => [rootStep])
    getWorkflowToolsByIds.mockImplementation(async () => [tool])

    const res = await ListWorkflowTemplatesApi(makeContext())
    const entry = res.data.data[0]
    expect(entry.rootStep).not.toBeNull()
    expect(entry.rootStep.id).toBe(rootStep.id)
    expect(entry.rootStep.workflowTemplateId).toBe(TEMPLATE.id)
    expect(entry.rootStep.tool).toEqual(tool)
  })
})
