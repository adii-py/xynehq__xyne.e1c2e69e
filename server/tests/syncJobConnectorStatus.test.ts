import { describe, expect, test, mock, beforeAll, afterAll } from "bun:test"

// Auth type enum values (AuthType.OAuth === "oauth", AuthType.ServiceAccount
// === "service_account").
const OAuth = "oauth"
const ServiceAccount = "service_account"

// DB column names for the sync_jobs table that the lookup filters on.
const COL_APP = "app_type"
const COL_AUTH = "auth_type"
const COL_EMAIL = "email"

// Extract (column -> value) pairs encoded in a drizzle SQL condition so the
// mocked db can emulate a store holding sync jobs for a given auth type.
function extractColumnValues(node: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  const visited = new Set<unknown>()
  function pair(arr: any) {
    let col: string | null = null
    for (const c of arr) {
      if (c && typeof c === "object") {
        if (c.dataType && typeof c.name === "string") col = c.name
        else if ("value" in c && typeof c.value === "string" && col) {
          out[col] = c.value
          col = null
        }
      }
    }
  }
  function walk(n: unknown) {
    if (n == null || typeof n !== "object" || visited.has(n)) return
    visited.add(n)
    if (Array.isArray(n)) {
      pair(n)
      for (const c of n) walk(c)
    } else {
      for (const k of Object.keys(n)) {
        const v = (n as Record<string, unknown>)[k]
        if (v && typeof v === "object") walk(v)
      }
    }
  }
  walk(node)
  return out
}

const email = "bob@example.com"

function driveJobRow() {
  return {
    id: 1,
    workspaceId: 1,
    externalId: "ext-drive-1",
    workspaceExternalId: "ws-ext-1",
    email,
    connectorId: 10,
    type: "ChangeToken",
    status: "Successful",
    app: "google-drive",
    authType: OAuth,
    config: { type: "updatedAt", updatedAt: new Date("2025-01-01T00:00:00.000Z") },
    lastRanOn: new Date("2025-01-01T00:00:00.000Z"),
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    updatedAt: new Date("2025-01-01T00:00:00.000Z"),
    deletedAt: null,
  }
}

// Simulates a store holding a Google Drive sync job for one auth type. The
// search flow's lookup is filtered by the auth type it actually queries with,
// so the reported connector flags reveal which auth type was used.
let jobAuthType: string = OAuth

const db = {
  select() {
    return {
      from() {
        return {
          where: async (condition: unknown) => {
            const cols = extractColumnValues(condition)
            if (
              cols[COL_APP] === "google-drive" &&
              cols[COL_AUTH] === jobAuthType &&
              cols[COL_EMAIL] === email
            ) {
              return [driveJobRow()]
            }
            return []
          },
        }
      },
    }
  },
}

let capturedOptions: Record<string, unknown> | null = null

const vespaService = new Proxy({} as Record<string, unknown>, {
  get: (_target, prop: string | symbol) => {
    if (prop === "searchVespa") {
      return async (
        _query: unknown,
        _email: unknown,
        _app: unknown,
        _entity: unknown,
        options: Record<string, unknown>,
      ) => {
        capturedOptions = options
        return { root: { fields: { totalCount: 1 } } }
      }
    }
    return async () => undefined
  },
})

mock.module("@xyne/vespa-ts", () => ({
  createVespaService: () => vespaService,
  createDefaultConfig: () => ({}),
}))

mock.module("@/db/connector", () => ({
  db: {},
  getConnectorByAppAndEmailId: async () => {
    throw new Error("no connector")
  },
}))

mock.module("@/db/client", () => ({
  db,
}))

mock.module("@/logger", () => ({
  getLogger: () => ({
    child: () => ({
      error: () => {},
      info: () => {},
      warn: () => {},
      debug: () => {},
    }),
  }),
}))

describe("sync job connector status auth type", () => {
  let searchVespa: (q: string, e: string, a: null, en: null, o?: object) => Promise<unknown>
  const originalNodeEnv = process.env.NODE_ENV

  beforeAll(async () => {
    const mod = await import("@/search/vespa")
    searchVespa = mod.searchVespa
  })

  afterAll(() => {
    process.env.NODE_ENV = originalNodeEnv
  })

  test("reports Google Drive connected from OAuth sync jobs outside production", async () => {
    process.env.NODE_ENV = "development"
    jobAuthType = OAuth
    capturedOptions = null
    // Only an OAuth Google Drive sync job exists in the store.
    await searchVespa("query", email, null, null)
    expect(capturedOptions?.isDriveConnected).toBe(true)
    expect(capturedOptions?.isGmailConnected).toBe(false)
    expect(capturedOptions?.isCalendarConnected).toBe(false)
  })

  test("does not count service-account sync jobs as connected outside production", async () => {
    process.env.NODE_ENV = "development"
    jobAuthType = ServiceAccount
    capturedOptions = null
    // Only a service-account Google Drive sync job exists. Outside production
    // the flow must look for OAuth jobs, so Drive must NOT be connected.
    await searchVespa("query", email, null, null)
    expect(capturedOptions?.isDriveConnected).toBe(false)
    expect(capturedOptions?.isGmailConnected).toBe(false)
  })
})
