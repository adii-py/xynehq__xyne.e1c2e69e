// Ensure required environment variables are present before any module import.
// callApiMocks is imported before @/api/calls is loaded, so these are set first.
process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.LIVEKIT_API_KEY ??= "test-livekit-key"
process.env.LIVEKIT_API_SECRET ??= "test-livekit-secret"

import { mock } from "bun:test"
import { HTTPException } from "hono/http-exception"
import { calls, callParticipants, callInvitedUsers } from "@/db/schema/calls"
import { users } from "@/db/schema"

const TABLE = Symbol.for("drizzle:Name")
function tableName(table: unknown): string | undefined {
  if (!table || typeof table !== "object") return undefined
  return (table as Record<symbol, string | undefined>)[TABLE]
}

// Shared mutable state that tests configure before calling the API.
export interface CallMockState {
  user: Record<string, unknown> | null
  call: Record<string, unknown> | null
  participant: Record<string, unknown> | null
  invited: Record<string, unknown> | null
}

const state: CallMockState = {
  user: null,
  call: null,
  participant: null,
  invited: null,
}

export function setCallMocks(next: Partial<CallMockState>): void {
  Object.assign(state, next)
}

export interface DbUpdate {
  table: string | undefined
  set: Record<string, unknown>
}

const updates: DbUpdate[] = []
export function getDbUpdates(): DbUpdate[] {
  return updates
}

function resolveRows(table: string | undefined): Record<string, unknown>[] {
  switch (table) {
    case "users":
      return state.user ? [state.user] : []
    case "calls":
      return state.call ? [state.call] : []
    case "call_participants":
      return state.participant ? [state.participant] : []
    case "call_invited_users":
      return state.invited ? [state.invited] : []
    default:
      return []
  }
}

function makeSelectResult(rows: Record<string, unknown>[]) {
  const result: any = {
    then(onFulfilled: unknown, onRejected: unknown) {
      return Promise.resolve(rows).then(onFulfilled as any, onRejected as any)
    },
    limit: (n: number) => Promise.resolve(rows.slice(0, n)),
  }
  return result
}

export const mockDb = {
  select() {
    return {
      from(table: unknown) {
        const name = tableName(table)
        return {
          where() {
            return makeSelectResult(resolveRows(name))
          },
        }
      },
    }
  },
  update(table: unknown) {
    const name = tableName(table)
    return {
      set(values: Record<string, unknown>) {
        return {
          where: async () => {
            updates.push({ table: name, set: values })
          },
        }
      },
    }
  },
  insert() {
    return {
      values() {
        return { returning: async () => [] }
      },
    }
  },
}

// Register mocks BEFORE importing the calls api module.
mock.module("@/db/client", () => ({ db: mockDb }))

mock.module("livekit-server-sdk", () => {
  class AccessToken {}
  class RoomServiceClient {
    deleteRoom() {
      return Promise.resolve()
    }
    listRooms() {
      return Promise.resolve([])
    }
  }
  return { AccessToken, RoomServiceClient }
})

let callsApiPromise: Promise<typeof import("@/api/calls")> | null = null
export function getCallsApi() {
  callsApiPromise ??= import("@/api/calls")
  return callsApiPromise
}

export function makeContext(userEmail: string, body: Record<string, unknown>) {
  return {
    get: () => ({ sub: userEmail }),
    req: { json: async () => body },
    json: (payload: unknown, status = 200) =>
      new Response(JSON.stringify(payload), {
        status,
        headers: { "content-type": "application/json" },
      }),
  } as any
}

export interface EndpointResult {
  status: number
  body: Record<string, unknown> | null
  httpException: HTTPException | null
}

export async function callEndpoint(
  fn: (c: any) => Promise<Response>,
  ctx: any,
): Promise<EndpointResult> {
  try {
    const res = await fn(ctx)
    const text = await res.text()
    let body: Record<string, unknown> | null = null
    try {
      body = JSON.parse(text)
    } catch {
      body = null
    }
    return { status: res.status, body, httpException: null }
  } catch (error) {
    if (error instanceof HTTPException) {
      return { status: error.status, body: null, httpException: error }
    }
    throw error
  }
}

export function makeUserId(seed: number): string {
  return `user-id-${seed}`
}

// Exports used only to keep the schema imports referenced (avoid tree-shake confusion)
export const __schema = { calls, callParticipants, callInvitedUsers, users }
