import { describe, expect, test, mock } from "bun:test"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.NODE_ENV ??= "development"

// These mocks must be registered before importing connector.ts so that its
// dependencies (real DB client, real arctic, pino logger) never run.
mock.module("../db/client", () => ({ db: {} }))
mock.module("../logger", () => ({
  getLogger: () => ({
    info: () => {},
    error: () => {},
    warn: () => {},
    debug: () => {},
    child: () => ({
      info: () => {},
      error: () => {},
      warn: () => {},
      debug: () => {},
    }),
  }),
}))
mock.module("arctic", () => ({
  Google: class {
    constructor(
      public clientId: string,
      public clientSecret: string,
      public redirectURI: string,
    ) {}
    async refreshAccessToken(_refreshToken: string) {
      throw new Error("refresh should not be invoked")
    }
  },
  MicrosoftEntraId: class {},
}))

import {
  MissingOauthConnectorCredentialsError,
  NoOauthConnectorFound,
} from "@/errors"

const DRIZZLE_TABLE_NAME = Symbol.for("drizzle:Name")
function getTableName(table: unknown): string | undefined {
  if (!table || typeof table !== "object") return undefined
  return (table as Record<symbol, string | undefined>)[DRIZZLE_TABLE_NAME]
}

type ConnectorRow = Record<string, any>

function buildConnectorRow(overrides: Record<string, any> = {}): ConnectorRow {
  return {
    id: 1,
    workspaceId: 1,
    userId: 1,
    externalId: "ext-drive",
    workspaceExternalId: "ws-ext-1",
    name: "Google Drive",
    type: "SaaS",
    authType: "oauth",
    app: "google-drive",
    config: {},
    credentials: null,
    subject: "user@example.com",
    oauthCredentials: null,
    status: "connected",
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    updatedAt: new Date("2025-01-01T00:00:00.000Z"),
    ...overrides,
  }
}

function createMockTrx(connectorRow: ConnectorRow | null) {
  const updateCalls: Array<{ tableName?: string; values?: unknown }> = []
  const trx = {
    select() {
      return {
        from(table: unknown) {
          const tableName = getTableName(table)
          return {
            where: () => ({
              limit: async () =>
                tableName === "connectors" && connectorRow
                  ? [connectorRow]
                  : [],
            }),
          }
        },
      }
    },
    update(table: unknown) {
      const call: { tableName?: string; values?: unknown } = {
        tableName: getTableName(table),
      }
      updateCalls.push(call)
      return {
        set(values: unknown) {
          call.values = values
          return {
            where() {
              return { returning: async () => [] }
            },
          }
        },
      }
    },
  }
  return { trx, updateCalls }
}

async function loadGetOAuthConnectorWithCredentials() {
  const module = await import(
    `../db/connector.ts?oauthStableTest=${Date.now()}-${Math.random()}`
  )
  return module.getOAuthConnectorWithCredentials
}

const future = new Date(Date.now() + 2 * 60 * 60 * 1000)
const validCredentials = JSON.stringify({
  data: {
    access_token: "valid-access-token",
    refresh_token: "valid-refresh-token",
    accessTokenExpiresAt: future.toISOString(),
  },
})

describe("getOAuthConnectorWithCredentials - stable behavior", () => {
  test("returns a connector whose access token is not yet expired without refreshing", async () => {
    const connectorRow = buildConnectorRow({
      oauthCredentials: validCredentials,
    })
    const { trx, updateCalls } = createMockTrx(connectorRow)
    const getOAuthConnectorWithCredentials =
      await loadGetOAuthConnectorWithCredentials()

    const result = await getOAuthConnectorWithCredentials(trx, 1)

    expect(result.oauthCredentials.data.access_token).toBe("valid-access-token")
    // No refresh should have triggered, so the connector must not be updated.
    expect(updateCalls).toHaveLength(0)
  })

  test("throws MissingOauthConnectorCredentialsError when no OAuth credentials are stored", async () => {
    const connectorRow = buildConnectorRow({ oauthCredentials: null })
    const { trx } = createMockTrx(connectorRow)
    const getOAuthConnectorWithCredentials =
      await loadGetOAuthConnectorWithCredentials()

    let thrown: unknown
    try {
      await getOAuthConnectorWithCredentials(trx, 1)
    } catch (err) {
      thrown = err
    }

    expect(thrown).toBeInstanceOf(MissingOauthConnectorCredentialsError)
  })

  test("throws NoOauthConnectorFound when no OAuth connector exists for the id", async () => {
    const { trx } = createMockTrx(null)
    const getOAuthConnectorWithCredentials =
      await loadGetOAuthConnectorWithCredentials()

    let thrown: unknown
    try {
      await getOAuthConnectorWithCredentials(trx, 999)
    } catch (err) {
      thrown = err
    }

    expect(thrown).toBeInstanceOf(NoOauthConnectorFound)
  })
})
