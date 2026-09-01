import { describe, expect, mock, test } from "bun:test"
import { Models } from "@/ai/types"
import { validatePostgresQuery } from "@/lib/sqlValidator"

let capturedPrompt = ""

mock.module("@/config", () => ({
  default: { sqlInferenceModel: Models.Claude_Sonnet_4 },
}))
mock.module("@/ai/provider", () => ({
  getProviderByModel: mock((modelId: any) => ({
    converse: mock(async (messages: any) => {
      capturedPrompt = messages[0]?.content?.[0]?.text ?? ""
      return { text: '{"sql": "SELECT name FROM public.customers", "notes": "ok"}' }
    }),
  })),
}))

import { generatePostgresSQL } from "@/lib/sqlInference"
import type { DatabaseTableSchemaDoc } from "@/integrations/database/types"

describe("Postgres schema information used during SQL generation", () => {
  test("sample values captured while ingesting schemas are included in the SQL-generation prompt", async () => {
    const schema: DatabaseTableSchemaDoc = {
      source: "database_connector",
      connectorId: "conn-1",
      tableName: "customers",
      schema: "public",
      columns: [
        { name: "id", type: "integer", nullable: false, isPrimaryKey: true },
        { name: "status", type: "text", nullable: true, isPrimaryKey: false },
        { name: "tier", type: "text", nullable: true, isPrimaryKey: false },
      ],
      primaryKey: ["id"],
      rowCount: 1200,
      columnStats: {
        status: {
          distinctCount: 3,
          nullCount: 4,
          sampleValues: ["active", "inactive", "pending"],
        },
        tier: {
          distinctCount: 4,
          nullCount: 0,
          sampleValues: ["free", "pro", "business", "enterprise"],
        },
      },
    }

    const result = await generatePostgresSQL("list all companies and their account status", [schema])

    expect(result?.sql).toBe("SELECT name FROM public.customers")
    expect(capturedPrompt).toContain("sample values: active, inactive, pending")
    expect(capturedPrompt).toContain("sample values: free, pro, business, enterprise")
  })

  test("validatePostgresQuery accepts ILIKE patterns used for entity/name matching", () => {
    const res = validatePostgresQuery(
      "SELECT id, name FROM public.customers WHERE name ILIKE '%acme%' OR name ILIKE '%globex%'",
      ["customers"],
    )
    expect(res.isValid).toBe(true)
    expect(res.error).toBeUndefined()
  })
})
