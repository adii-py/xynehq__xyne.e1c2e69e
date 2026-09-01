import { describe, expect, mock, test } from "bun:test"
import { KbItemsSchema } from "@xyne/vespa-ts/types"
import type { DatabaseTableSchemaDoc } from "../integrations/database/types"

process.env.ENCRYPTION_KEY ??= "A".repeat(43)
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "A".repeat(43)

type SchemaDoc = DatabaseTableSchemaDoc

// Captures the schema documents actually handed to SQL generation so tests can
// assert the schema carried in search-result metadata is genuinely ingested.
const generatedFor: SchemaDoc[][] = []
const mockGenerateSQL = mock(async (_query: string, schemas: SchemaDoc[]) => {
  generatedFor.push(schemas)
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
  "../lib/databaseContext.ts?metadataIngestion=" + Math.random()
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

function schemaSearchResult(overrides: Record<string, unknown> = {}) {
  return {
    fields: {
      sddocname: KbItemsSchema,
      mimeType: "application/x-database-schema",
      ...overrides,
    },
  }
}

describe("schema metadata ingestion", () => {
  test("builds precomputed DB context from schema stored in search-result metadata when chunks are absent", async () => {
    generatedFor.length = 0
    const schema = schemaDoc()
    // Metadata carries the full schema; there is no chunk stream to fall back on.
    const result = schemaSearchResult({
      metadata: JSON.stringify({
        source: "database_connector",
        connectorId: "conn1",
        tableName: "orders",
        schema,
      }),
      chunks_summary: [],
    })

    const map = await buildPrecomputedDbContext([result], "total order value", 1, 1)

    expect(map.size).toBe(1)
    const context = map.get("conn1")
    expect(context).toBeDefined()
    expect(context).toContain("SELECT id FROM orders")
    // The schema handed to SQL generation must be the one carried in metadata.
    expect(generatedFor).toHaveLength(1)
    expect(generatedFor[0][0].tableName).toBe("orders")
    expect(generatedFor[0][0].columns.map((c) => c.name)).toEqual(["id", "amount"])
  })

  test("reassembles a schema split across out-of-order chunks by index order", async () => {
    generatedFor.length = 0
    const schema = schemaDoc()
    const serialized = JSON.stringify(schema)
    const mid = Math.floor(serialized.length / 2)
    const first = serialized.slice(0, mid)
    const second = serialized.slice(mid)

    const result = schemaSearchResult({
      metadata: JSON.stringify({
        source: "database_connector",
        connectorId: "conn1",
        tableName: "orders",
      }),
      // Chunks arrive out of order; index should be used to reassemble.
      chunks_summary: [
        { chunk: second, index: 1 },
        { chunk: first, index: 0 },
      ],
    })

    const map = await buildPrecomputedDbContext([result], "quarterly revenue", 1, 1)

    expect(map.size).toBe(1)
    const context = map.get("conn1")
    expect(context).toBeDefined()
    expect(context).toContain("SELECT id FROM orders")
    expect(generatedFor).toHaveLength(1)
    expect(generatedFor[0][0].tableName).toBe("orders")
  })
})
