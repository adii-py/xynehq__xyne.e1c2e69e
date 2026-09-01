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
    clientId: string
    clientSecret: string
    redirectURI: string
    constructor(clientId: string, clientSecret: string, redirectURI: string) {
      this.clientId = clientId
      this.clientSecret = clientSecret
      this.redirectURI = redirectURI
    }
    async refreshAccessToken(refreshToken: string) {
      // New arctic v3-style token result: accessors, not plain fields.
      return {
        accessToken: () => "fresh-access-token-abc",
        refreshToken: () => "fresh-refresh-token",
        accessTokenExpiresAt: () =>
          new Date(Date.now() + 2 * 60 * 60 * 1000),
        refreshTokenExpiresAt: () =>
          new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        scopes: () => [],
        tokenType: () => "bearer",
      }
    }
  },
  MicrosoftEntraId: class {},
}))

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

function buildProviderRow(overrides: Record<string, any> = {}): ConnectorRow {
  return {
    id: 10,
    workspaceId: 1,
    userId: 1,
    externalId: "ext-provider",
    workspaceExternalId: "ws-ext-1",
    connectorId: 1,
    clientId: "client-id-1",
    clientSecret: "client-secret-1",
    oauthScopes: ["https://www.googleapis.com/auth/drive"],
    app: "google-drive",
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    updatedAt: new Date("2025-01-01T00:00:00.000Z"),
    ...overrides,
  }
}

interface MockTrx {
  trx: any
  updateCalls: Array<{
    tableName?: string
    values?: Record<string, unknown>
  }>
}

function createMockTrx(
  connectorRow: ConnectorRow,
  providerRow: ConnectorRow | null,
): MockTrx {
  const updateCalls: Array<{
    tableName?: string
    values?: Record<string, unknown>
  }> = []

  const trx = {
    select() {
      return {
        from(table: unknown) {
          const tableName = getTableName(table)
          if (tableName === "oauth_providers") {
            return {
              where: () => ({
                limit: async () => (providerRow ? [providerRow] : []),
              }),
            }
          }
          // connectors
          return {
            where: () => ({
              limit: async () => [connectorRow],
            }),
          }
        },
      }
    },
    update(table: unknown) {
      const call: { tableName?: string; values?: Record<string, unknown> } = {
        tableName: getTableName(table),
      }
      updateCalls.push(call)
      return {
        set(values: Record<string, unknown>) {
          call.values = values
          return {
            where() {
              if (call.tableName === "connectors") {
                return {
                  returning: async () => [
                    { ...connectorRow, ...(call.values as object) },
                  ],
                }
              }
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
    `../db/connector.ts?oauthRefreshTest=${Date.now()}-${Math.random()}`
  )
  return module.getOAuthConnectorWithCredentials
}

// Helper: a connector whose stored OAuth credentials are in the NEW nested
// "data" shape (snake_case access_token / refresh_token) with an expired
// access token.
function expiredConnector(app: string, refreshToken = "refresh-123") {
  const past = new Date(Date.now() - 60 * 60 * 1000) // expired 1h ago
  return buildConnectorRow({
    app,
    name: app,
    oauthCredentials: JSON.stringify({
      data: {
        access_token: "old-expired-access-token",
        refresh_token: refreshToken,
        accessTokenExpiresAt: past.toISOString(),
      },
    }),
  })
}

describe("getOAuthConnectorWithCredentials - refresh behavior", () => {
  test("refreshes an expired Google Drive access token using the stored refresh_token (new credential shape)", async () => {
    const connectorRow = expiredConnector("google-drive")
    const { trx, updateCalls } = createMockTrx(connectorRow, buildProviderRow())
    const getOAuthConnectorWithCredentials =
      await loadGetOAuthConnectorWithCredentials()

    const result = await getOAuthConnectorWithCredentials(trx, 1)

    // The refreshed connector must carry the fresh access token.
    expect(result.oauthCredentials.data.access_token).toBe(
      "fresh-access-token-abc",
    )
    // The future expiry must have been persisted.
    expect(
      new Date(result.oauthCredentials.data.accessTokenExpiresAt).getTime(),
    ).toBeGreaterThan(Date.now())
    // The DB must have been updated with the refreshed credentials.
    expect(updateCalls).toHaveLength(1)
    expect(updateCalls[0]?.tableName).toBe("connectors")
    const storedCreds = JSON.parse(
      updateCalls[0]?.values?.oauthCredentials as string,
    )
    expect(storedCreds.data.access_token).toBe("fresh-access-token-abc")
  })

  test("refreshes an expired Gmail access token (Google app coverage extended beyond Drive)", async () => {
    const connectorRow = expiredConnector("gmail", "refresh-gmail-456")
    const { trx, updateCalls } = createMockTrx(
      connectorRow,
      buildProviderRow({ app: "gmail" }),
    )
    const getOAuthConnectorWithCredentials =
      await loadGetOAuthConnectorWithCredentials()

    const result = await getOAuthConnectorWithCredentials(trx, 1)

    expect(result.oauthCredentials.data.access_token).toBe(
      "fresh-access-token-abc",
    )
    expect(updateCalls).toHaveLength(1)
    const storedCreds = JSON.parse(
      updateCalls[0]?.values?.oauthCredentials as string,
    )
    expect(storedCreds.data.access_token).toBe("fresh-access-token-abc")
  })
})
