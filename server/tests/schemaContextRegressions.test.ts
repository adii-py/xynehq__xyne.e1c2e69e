import { describe, expect, mock, test } from "bun:test"
import { KbItemsSchema } from "@xyne/vespa-ts/types"
import type { DatabaseTableSchemaDoc } from "../integrations/database/types"

process.env.ENCRYPTION_KEY ??= "A".repeat(43)
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "A".repeat(43)

type SchemaDoc = DatabaseTableSchemaDoc

const mockGenerateSQL = mock(async (_query: string, schemas: SchemaDoc[]) => {
  return { sql: "SELECT id FROM orders", notes: "metric query" }
})
const mockGetDatabaseConnectorForUser = mock(async () => ({
  id: "conn1",
  type: "database",
  config: { engine: "postgres", host: "localhost", database: "acme", schema: "public" },
  credentials: JSON.stringify({ kind: "database", username: "u", password: "p" }),
}))
const mockGetDatabaseConnectorExternalIdByKbCollectionId = mock(async () => null)
const mockGetDatabaseConnectorConfig = mock(() => ({
  engine: "postgres",
  host: "localhost",
  database: "acme",
  auth: { username: "u", password: "p" },
}))
const mockValidate = mock(() => ({ isValid: true, sanitizedSQL: "SELECT id FROM orders" }))
const mockExecute = mock(async () => [{ id: 42 }])

const mockLogger = {
  info: mock(() => {}),
  warn: mock(() => {}),
  error: mock(() => {}),
  debug: mock(() => {}),
  child() {
    return mockLogger
  },
}

mock.module("@/logger", () => ({
  getLogger: () => mockLogger,
  getLoggerWithChild: () => () => mockLogger,
  Subsystem: { Integrations: "Integrations", Chat: "Chat", Api: "Api", Vespa: "Vespa" },
}))
mock.module("@/db/client", () => ({ db: {} }))
mock.module("@/db/connector", () => ({
  getDatabaseConnectorForUser: mockGetDatabaseConnectorForUser,
  getDatabaseConnectorExternalIdByKbCollectionId: mockGetDatabaseConnectorExternalIdByKbCollectionId,
}))
mock.module("@/api/databaseConnector", () => ({
  getDatabaseConnectorConfig: mockGetDatabaseConnectorConfig,
}))
mock.module("../lib/sqlInference.ts", () => ({
  generatePostgresSQL: mockGenerateSQL,
}))
mock.module("../lib/sqlValidator.ts", () => ({
  validatePostgresQuery: mockValidate,
}))
mock.module("@/integrations/database", () => ({
  MIME_DATABASE_SCHEMA: "application/x-database-schema",
}))
mock.module("@/integrations/database/client", () => ({
  createClient: mock(() => ({
    connect: mock(async () => {}),
    disconnect: mock(async () => {}),
    executeReadOnlyQuery: mockExecute,
  })),
}))

const { buildPrecomputedDbContext } = await import(
  "../lib/databaseContext.ts?schemaRegressions=" + Math.random()
)

function schemaDoc(): SchemaDoc {
  return {
    source: "database_connector",
    connectorId: "conn1",
    tableName: "orders",
    schema: "public",
    columns: [
      { name: "id", type: "integer", nullable: false, isPrimaryKey: true },
      { name: "amount", type: "numeric", nullable: true },
    ],
    primaryKey: ["id"],
    description: "orders table",
  }
}

function searchResult(overrides: Record<string, unknown> = {}) {
  return {
    fields: {
      sddocname: KbItemsSchema,
      mimeType: "application/x-database-schema",
      ...overrides,
    },
  }
}

describe("precomputed DB context regressions", () => {
  test("still builds context from a legacy chunk-only schema doc (no schema in metadata)", async () => {
    const schema = schemaDoc()
    // Legacy style: schema JSON lives only in the chunk stream, not in metadata.
    const result = searchResult({
      metadata: JSON.stringify({
        source: "database_connector",
        connectorId: "conn1",
        tableName: "orders",
      }),
      chunks_summary: [{ chunk: JSON.stringify(schema), index: 0 }],
    })

    const map = await buildPrecomputedDbContext([result], "total order value", 1, 1)

    expect(map.size).toBe(1)
    expect(map.get("conn1")).toContain("SELECT id FROM orders")
  })

  test("returns an empty map for a non-schema search result without throwing", async () => {
    const map = await buildPrecomputedDbContext(
      [
        {
          fields: {
            sddocname: KbItemsSchema,
            mimeType: "text/markdown",
          },
        },
      ],
      "total order value",
      1,
      1,
    )

    expect(map.size).toBe(0)
  })

  test("returns an empty map when the query is blank", async () => {
    const schema = schemaDoc()
    const result = searchResult({
      metadata: JSON.stringify({
        source: "database_connector",
        connectorId: "conn1",
        tableName: "orders",
        schema,
      }),
    })

    const map = await buildPrecomputedDbContext([result], "   ", 1, 1)

    expect(map.size).toBe(0)
  })
})
