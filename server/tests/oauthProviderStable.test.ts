import { describe, expect, test } from "bun:test"
import { Apps } from "@/search/types"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

const { createOAuthProvider, getOAuthProviderByConnectorId } = await import(
  "@/db/oauthProvider"
)

function isSqlCond(ch: any): boolean {
  return !!ch && typeof ch === "object" && Array.isArray(ch.queryChunks)
}
function isColumn(ch: any): boolean {
  return (
    !!ch && typeof ch === "object" && typeof ch.name === "string" && !!ch.table
  )
}
function isParam(ch: any): boolean {
  return !!ch && typeof ch === "object" && ch.constructor?.name === "Param"
}
function isStringChunk(ch: any): boolean {
  return (
    !!ch && typeof ch === "object" && ch.constructor?.name === "StringChunk"
  )
}

function chunksToPredicate(chunks: any[]): (row: any) => boolean {
  const pieces: Array<{ pred: (r: any) => boolean; op: "and" | "or" }> = []
  let pendingOp: "and" | "or" = "and"
  let currentCol: string | null = null
  for (const ch of chunks) {
    if (isSqlCond(ch)) {
      pieces.push({ pred: chunksToPredicate(ch.queryChunks), op: pendingOp })
      currentCol = null
    } else if (isStringChunk(ch)) {
      const s = String(ch.value).trim()
      if (s === "and") pendingOp = "and"
      else if (s === "or") pendingOp = "or"
      else if (s === "(" || s === ")" || s === "") {
        // no-op
      }
    } else if (isColumn(ch)) {
      currentCol = ch.name
    } else if (isParam(ch)) {
      if (currentCol) {
        const col = currentCol
        const value = ch.value
        pieces.push({ pred: (row) => row[col] === value, op: pendingOp })
        currentCol = null
      }
    }
  }
  return (row) => {
    let result: boolean | null = null
    for (const p of pieces) {
      if (result === null) result = p.pred(row)
      else if (p.op === "and") result = result && p.pred(row)
      else result = result || p.pred(row)
    }
    return result ?? true
  }
}

function wherePredicate(conds: any[]): (row: any) => boolean {
  const preds = conds.map((c) => chunksToPredicate(c?.queryChunks ?? []))
  if (preds.length === 0) return () => true
  return (row) => preds.every((p) => p(row))
}

function makeProviderDb(rows: any[]) {
  return {
    select: () => ({
      from: () => ({
        where: (...conds: any[]) => {
          const pred = wherePredicate(conds)
          return {
            limit: (n: number) =>
              Promise.resolve(rows.filter(pred).slice(0, n)),
          }
        },
      }),
    }),
    insert: () => ({
      values: (data: any) => ({
        returning: () =>
          Promise.resolve([
            { id: 99, ...data, externalId: "generated-external-id" },
          ]),
      }),
    }),
  }
}

describe("createOAuthProvider - stable behaviour", () => {
  test("inserts a new provider and returns it with the provided fields", async () => {
    const db = makeProviderDb([]) as any
    const inserted = await createOAuthProvider(db, {
      workspaceId: 5,
      userId: 9,
      workspaceExternalId: "ws-1",
      connectorId: 7,
      clientId: "client-id",
      clientSecret: "client-secret",
      oauthScopes: ["scope-a"],
      app: Apps.Gmail,
    })

    expect(inserted).toBeDefined()
    expect(inserted.workspaceId).toBe(5)
    expect(inserted.userId).toBe(9)
    expect(inserted.connectorId).toBe(7)
    expect(inserted.app).toBe(Apps.Gmail)
    expect(inserted.externalId).toBeDefined()
  })
})

describe("getOAuthProviderByConnectorId - stable behaviour", () => {
  test("returns the provider matching the connector id", async () => {
    const rows = [
      { id: 1, container_id: 55, app_type: Apps.Gmail, client_id: "c1" },
      { id: 2, container_id: 56, app_type: Apps.GoogleDrive, client_id: "c2" },
    ]
    const db = makeProviderDb(rows) as any

    const result = await getOAuthProviderByConnectorId(db, 56)

    expect(result).toHaveLength(1)
    expect(result[0].id).toBe(2)
    expect(result[0].client_id).toBe("c2")
  })

  test("throws when no provider exists for the connector id", async () => {
    const rows = [
      { id: 1, container_id: 55, app_type: Apps.Gmail, client_id: "c1" },
    ]
    const db = makeProviderDb(rows) as any

    await expect(
      getOAuthProviderByConnectorId(db, 999),
    ).rejects.toThrow("Could not get the provider")
  })
})
