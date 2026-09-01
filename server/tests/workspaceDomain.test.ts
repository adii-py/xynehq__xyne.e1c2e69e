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

function mockInsertTrx(returned: any[]) {
  return {
    insert() {
      return {
        values() {
          return {
            returning: async () => returned,
          }
        },
      }
    },
  }
}

describe("workspace domain helpers", () => {
  afterEach(() => {
    workspaceRows = []
  })

  test("getWorkspaceByDomain returns workspaces matching the domain", async () => {
    const { getWorkspaceByDomain } = await import("@/db/workspace")

    const workspace = {
      id: 1,
      name: "Example",
      domain: "example.com",
      createdBy: "owner@example.com",
      externalId: "ws-1",
    }
    workspaceRows = [workspace]

    const result = await getWorkspaceByDomain("example.com")

    expect(result[0].id).toBe(1)
    expect(result[0].domain).toBe("example.com")
  })

  test("mustGetWorkspaceByDomain throws when no workspace has the domain", async () => {
    const { mustGetWorkspaceByDomain } = await import("@/db/workspace")

    workspaceRows = []

    await expect(
      mustGetWorkspaceByDomain("missing.example.com"),
    ).rejects.toThrow()
  })

  test("createWorkspace derives the workspace name and inserts with the given creator and domain", async () => {
    const { createWorkspace } = await import("@/db/workspace")

    const inserted = {
      id: 3,
      externalId: "clxabc123",
      createdBy: "sar@example.com",
      domain: "acme@example.org",
      name: "Acme",
    }
    const trx = mockInsertTrx([inserted])

    const result = await createWorkspace(
      trx as any,
      "sar@example.com",
      "acme@example.org",
    )

    expect(result[0]).toMatchObject({
      createdBy: "sar@example.com",
      domain: "acme@example.org",
      name: "Acme",
    })
    expect(result[0].externalId).toBeTruthy()
  })
})
