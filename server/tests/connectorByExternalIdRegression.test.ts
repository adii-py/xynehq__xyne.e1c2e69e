import { describe, expect, test } from "bun:test"
import { Apps, AuthType, ConnectorStatus, ConnectorType } from "@/shared/types"
import { getConnectorByExternalId } from "@/db/connector"
import { NoConnectorsFound } from "@/errors"

/**
 * Regression tests for getConnectorByExternalId, an adjacent DB accessor in the
 * same module that is not affected by app-based lookup changes. It must keep
 * returning the matching connector for a given external id + user, and keep
 * throwing NoConnectorsFound when no row matches. This protects the surrounding
 * connector lookup behavior from regressing.
 */
function makeMockTrx(rows: any[]) {
  return {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve(rows),
        }),
      }),
    }),
  }
}

const validRow = {
  id: 7,
  workspaceId: 1,
  userId: 2,
  externalId: "conn-abc",
  workspaceExternalId: "ws-xyz",
  name: "Primary Gmail",
  type: ConnectorType.SaaS,
  authType: AuthType.OAuth,
  app: Apps.Gmail,
  config: { inbox: "all" },
  credentials: null,
  subject: null,
  oauthCredentials: null,
  apiKey: null,
  status: ConnectorStatus.Connected,
  state: {},
  createdAt: new Date(),
  updatedAt: new Date(),
}

describe("getConnectorByExternalId", () => {
  test("returns the parsed connector for a matching external id and user", async () => {
    const trx: any = makeMockTrx([validRow])
    const connector = await getConnectorByExternalId(trx, "conn-abc", 2)

    expect(connector.externalId).toBe("conn-abc")
    expect(connector.id).toBe(7)
    expect(connector.userId).toBe(2)
  })

  test("throws NoConnectorsFound when no connector matches the external id", async () => {
    const trx: any = makeMockTrx([])
    await expect(getConnectorByExternalId(trx, "missing", 2)).rejects.toThrow(
      NoConnectorsFound,
    )
  })
})
