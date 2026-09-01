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

const fetchAllDataSourceFilesByName = mock(async () => null)
mock.module("@/search/vespa", () => ({
  ...realVespa,
  fetchAllDataSourceFilesByName,
}))

interface ContextLike {
  var: { jwtPayload: unknown }
  req: { param: (name: string) => string | undefined }
  json: (body: unknown, status?: number) => Response
}

function makeContext(jwtPayload: unknown, dataSourceName: string): ContextLike {
  return {
    var: { jwtPayload },
    req: {
      param: (name: string) => (name === "dataSourceName" ? dataSourceName : undefined),
    },
    json: (body, status = 200) =>
      new Response(JSON.stringify(body), { status }),
  }
}

async function jsonOf(res: Response) {
  return (await res.json()) as unknown
}

describe("ListDataSourceFilesApi", () => {
  test("returns the list of file fields when files exist", async () => {
    const ds = await import("@/api/dataSource")
    const handler = ds.ListDataSourceFilesApi as (c: ContextLike) => Promise<Response>

    const files = [
      { fields: { name: "a.pdf", id: "1", size: 10 } },
      { fields: { name: "b.txt", id: "2", size: 20 } },
    ]
    fetchAllDataSourceFilesByName.mockImplementation(async () => files)

    const c = makeContext({ sub: "user@example.com" }, "myDataSource")
    const res = await handler(c)
    expect(res.status).toBe(200)
    expect(await jsonOf(res)).toEqual([
      { name: "a.pdf", id: "1", size: 10 },
      { name: "b.txt", id: "2", size: 20 },
    ])
  })

  test("returns an empty array when no files exist", async () => {
    const ds = await import("@/api/dataSource")
    const handler = ds.ListDataSourceFilesApi as (c: ContextLike) => Promise<Response>

    fetchAllDataSourceFilesByName.mockImplementation(async () => null)

    const c = makeContext({ sub: "user@example.com" }, "emptyDataSource")
    const res = await handler(c)
    expect(res.status).toBe(200)
    expect(await jsonOf(res)).toEqual([])
  })
})
