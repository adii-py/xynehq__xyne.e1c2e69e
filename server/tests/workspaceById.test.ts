import { describe, expect, test, mock, afterEach } from "bun:test"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

let workspaceRows: any[]

const fakeDb = {
  select: () => ({
    from: () => ({
      where: () => ({ limit: async () => workspaceRows }),
    }),
  }),
}

mock.module("@/db/client", () => ({ db: fakeDb }))

describe("getWorkspaceById", () => {
  afterEach(() => {
    workspaceRows = []
  })

  test("returns the workspace registered for the connector's workspace id", async () => {
    const { getWorkspaceById } = await import("@/db/workspace")

    const connectorWorkspace = {
      id: 7,
      name: "Acme Corp",
      domain: "acme.example.com",
      createdBy: "owner@example.com",
      externalId: "ws-7",
    }
    workspaceRows = [connectorWorkspace]

    const result = await getWorkspaceById({} as any, 7)

    expect(result.id).toBe(7)
    expect(result.domain).toBe("acme.example.com")
    expect(result.name).toBe("Acme Corp")
  })

  test("rejects when no workspace is registered for the given id", async () => {
    const { getWorkspaceById } = await import("@/db/workspace")

    workspaceRows = []

    await expect(getWorkspaceById({} as any, 12345)).rejects.toThrow()
  })
})
