import { describe, test, expect, mock, beforeEach } from "bun:test"
import * as realVespa from "@/search/vespa"

// No-op logger so the handler does not depend on real pino output.
mock.module("@/logger", () => {
  const Subsystem = { Api: "api", Vespa: "vespa" }
  const noopLogger = {
    error: mock(),
    info: mock(),
    warn: mock(),
    debug: mock(),
    child: () => noopLogger,
  }
  return {
    Subsystem,
    getLogger: () => noopLogger,
    LogMiddleware: () => async (_c: any, next: () => any) => {
      await next()
    },
    getLoggerWithChild: () => () => noopLogger,
  }
})

const getDataSourcesByCreator = mock(async () => ({ root: {} }))
mock.module("@/search/vespa", () => ({
  ...realVespa,
  getDataSourcesByCreator,
}))

interface ContextLike {
  var: { jwtPayload: unknown }
  req: { param: () => undefined }
  json: (body: unknown, status?: number) => Response
}

function makeContext(jwtPayload: unknown): ContextLike {
  return {
    var: { jwtPayload },
    req: { param: () => undefined },
    json: (body, status = 200) =>
      new Response(JSON.stringify(body), { status }),
  }
}

async function jsonOf(res: Response) {
  return (await res.json()) as unknown
}

describe("ListDataSourcesApi (stable sibling)", () => {
  beforeEach(() => {
    getDataSourcesByCreator.mockReset()
    getDataSourcesByCreator.mockImplementation(async () => ({ root: {} }))
  })

  test("returns the datasources owned by the user", async () => {
    const ds = await import("@/api/dataSource")
    const handler = ds.ListDataSourcesApi as (c: ContextLike) => Promise<Response>

    getDataSourcesByCreator.mockImplementation(async () => ({
      root: {
        children: [
          { fields: { name: "sales", id: "ds1" } },
          { fields: { name: "support", id: "ds2" } },
        ],
      },
    }))

    const c = makeContext({ sub: "user@example.com" })
    const res = await handler(c)
    expect(res.status).toBe(200)
    expect(await jsonOf(res)).toEqual([
      { name: "sales", id: "ds1" },
      { name: "support", id: "ds2" },
    ])
  })

  test("returns an empty list when the user has no datasources", async () => {
    const ds = await import("@/api/dataSource")
    const handler = ds.ListDataSourcesApi as (c: ContextLike) => Promise<Response>

    getDataSourcesByCreator.mockImplementation(async () => ({ root: {} }))

    const c = makeContext({ sub: "user@example.com" })
    const res = await handler(c)
    expect(res.status).toBe(200)
    expect(await jsonOf(res)).toEqual([])
  })

  test("returns 401 when the JWT sub claim is not a string", async () => {
    const ds = await import("@/api/dataSource")
    const handler = ds.ListDataSourcesApi as (c: ContextLike) => Promise<Response>

    const c = makeContext({ sub: 12345 })
    const res = await handler(c)
    expect(res.status).toBe(401)
  })

  test("returns 500 when the vespa lookup fails", async () => {
    const ds = await import("@/api/dataSource")
    const handler = ds.ListDataSourcesApi as (c: ContextLike) => Promise<Response>

    getDataSourcesByCreator.mockImplementation(async () => {
      throw new Error("vespa down")
    })

    const c = makeContext({ sub: "user@example.com" })
    const res = await handler(c)
    expect(res.status).toBe(500)
  })
})
