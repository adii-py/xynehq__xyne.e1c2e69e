import { describe, expect, test } from "bun:test"
import { SearchModes } from "@xyne/vespa-ts/types"
import type { SelectPersonalization } from "../db/schema"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

type Params = SelectPersonalization["parameters"]

function allParams(nativeRankAlpha: number): Params {
  const params: Record<string, { alpha?: number }> = {}
  for (const mode of Object.values(SearchModes)) {
    params[mode] = { alpha: 0.5 }
  }
  params[SearchModes.NativeRank] = { alpha: nativeRankAlpha }
  return params as Params
}

/**
 * Mock trx that serves a preconfigured result for a
 * select().from().where().limit(1) personalization lookup.
 */
function createMockLookupTrx(rows: (SelectPersonalization | undefined)[]) {
  return {
    select() {
      return {
        from() {
          return {
            where() {
              return {
                limit: async () =>
                  rows.filter((row): row is SelectPersonalization => row !== undefined),
              }
            },
          }
        },
      }
    },
  } as any
}

const personalizationRow: SelectPersonalization = {
  id: 42,
  workspaceId: 12,
  userId: 9,
  email: "ada@example.com",
  parameters: allParams(0.72),
  createdAt: new Date("2025-03-01T00:00:00.000Z"),
  updatedAt: new Date("2025-03-02T00:00:00.000Z"),
}

describe("getUserPersonalization", () => {
  test("returns the stored personalization for an existing userId", async () => {
    const module = await import(
      `../db/personalization?getExisting=${Date.now()}-${Math.random()}`
    )
    const trx = createMockLookupTrx([personalizationRow])

    const result = await module.getUserPersonalization(trx, 9)

    expect(result).not.toBeNull()
    expect(result?.userId).toBe(9)
    expect(result?.email).toBe("ada@example.com")
    expect(result?.parameters[SearchModes.NativeRank]?.alpha).toBe(0.72)
  })

  test("returns null when no personalization exists for the userId", async () => {
    const module = await import(
      `../db/personalization?getNull=${Date.now()}-${Math.random()}`
    )
    const trx = createMockLookupTrx([])

    const result = await module.getUserPersonalization(trx, 999)

    expect(result).toBeNull()
  })
})
