import { describe, expect, test } from "bun:test"
import { SearchModes } from "@xyne/vespa-ts/types"
import type { SelectPersonalization } from "../db/schema"

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

type Params = SelectPersonalization["parameters"]

/** Builds a full parameters object (z.record requires every SearchModes key). */
function allParams(nativeRankAlpha: number): Params {
  const params: Record<string, { alpha?: number }> = {}
  for (const mode of Object.values(SearchModes)) {
    params[mode] = { alpha: 0.5 }
  }
  params[SearchModes.NativeRank] = { alpha: nativeRankAlpha }
  return params as Params
}

/**
 * Builds a mock trx whose insert(...).values(...).onConflictDoUpdate()...
 * .returning() mimics an upsert against a pre-existing row (conflict on userId).
 * The DB applies the onConflictDoUpdate `set` to the existing row, so the
 * resulting record reflects exactly what would be persisted.
 */
function createMockUpsertTrx(existingRow: SelectPersonalization) {
  let capturedValues: Record<string, unknown> | undefined

  const trx = {
    insert() {
      return {
        values(values: Record<string, unknown>) {
          capturedValues = values
          return {
            onConflictDoUpdate(opts: { target: unknown; set: Record<string, unknown> }) {
              return {
                returning: async () => [
                  {
                    ...existingRow,
                    ...opts.set,
                    updatedAt: new Date("2025-01-02T00:00:00.000Z"),
                  },
                ],
              }
            },
          }
        },
      }
    },
  }

  return { trx: trx as any, capturedValues }
}

const existingRow = (overrides: Partial<SelectPersonalization> = {}): SelectPersonalization => ({
  id: 1,
  workspaceId: 100,
  userId: 7,
  email: "original@example.com",
  parameters: allParams(0.5),
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2025-01-01T00:00:00.000Z"),
  ...overrides,
})

describe("upsertUserPersonalization", () => {
  test("preserves the existing email when updating (conflict on userId)", async () => {
    const module = await import(
      `../db/personalization?upsertEmail=${Date.now()}-${Math.random()}`
    )
    const { trx } = createMockUpsertTrx(existingRow())

    const result = await module.upsertUserPersonalization(
      trx,
      7,
      "brand-new-email@example.com",
      100,
      allParams(0.8),
    )

    // email must remain the originally stored value, not the caller-provided one
    expect(result.email).toBe("original@example.com")
    // parameters are still updated with the new value
    expect(result.parameters[SearchModes.NativeRank]?.alpha).toBe(0.8)
  })

  test("preserves the existing workspaceId when updating (conflict on userId)", async () => {
    const module = await import(
      `../db/personalization?upsertWs=${Date.now()}-${Math.random()}`
    )
    const { trx } = createMockUpsertTrx(existingRow())

    const result = await module.upsertUserPersonalization(
      trx,
      7,
      "original@example.com",
      999,
      allParams(0.6),
    )

    // workspaceId must remain the originally stored value, not the caller-provided one
    expect(result.workspaceId).toBe(100)
  })

  test("rejects invalid parameters before writing anything", async () => {
    const module = await import(
      `../db/personalization?upsertInvalid=${Date.now()}-${Math.random()}`
    )
    const { trx, capturedValues } = createMockUpsertTrx(existingRow())

    await expect(
      module.upsertUserPersonalization(
        trx,
        7,
        "original@example.com",
        100,
        { notARealSearchMode: { alpha: 0.8 } } as any,
      ),
    ).rejects.toThrow(/Invalid newData format/)

    expect(capturedValues).toBeUndefined()
  })
})
