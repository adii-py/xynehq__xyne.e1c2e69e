import { describe, expect, test } from "bun:test"
import { Apps, AuthType, ConnectorStatus, ConnectorType } from "@/shared/types"
import { getConnectorByApp } from "@/db/connector"
import { NoConnectorsFound } from "@/errors"

/**
 * Behavioral tests for getConnectorByApp.
 *
 * getConnectorByApp looks up the single connector stored for a given app and
 * returns the parsed connector when one exists. It must throw NoConnectorsFound
 * when no connector is registered for that app, and it must surface a parse
 * error (rather than silently returning bad data) when the stored row cannot be
 * interpreted as a valid connector.
 *
 * The query layer is injected via the `trx` argument so no real database is
 * touched; only the returned result set is mocked.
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

describe("getConnectorByApp", () => {
  test("returns the parsed connector when one exists for the app", async () => {
    const trx: any = makeMockTrx([validRow])
    const connector = await getConnectorByApp(trx, Apps.Gmail)

    expect(connector.id).toBe(7)
    expect(connector.externalId).toBe("conn-abc")
    expect(connector.app).toBe(Apps.Gmail)
    expect(connector.name).toBe("Primary Gmail")
  })

  test("throws NoConnectorsFound when no connector is registered for the app", async () => {
    const trx: any = makeMockTrx([])
    await expect(getConnectorByApp(trx, Apps.Gmail)).rejects.toThrow(
      NoConnectorsFound,
    )
  })

  test("surfaces a parse error instead of throwing NoConnectorsFound for malformed data", async () => {
    const malformedRow = { ...validRow, app: "not-a-valid-app" }
    const trx: any = makeMockTrx([malformedRow])

    let error: unknown
    try {
      await getConnectorByApp(trx, Apps.Gmail)
      throw new Error("expected getConnectorByApp to reject")
    } catch (e) {
      error = e
    }

    // A malformed row is not a "missing connector"; the parse error must be
    // surfaced directly rather than being reported as if the app were absent.
    expect(error).not.toBeInstanceOf(NoConnectorsFound)
    expect((error as Error).name).toBe("ZodError")
  })
})
