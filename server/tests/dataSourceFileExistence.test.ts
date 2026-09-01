import {
  describe,
  expect,
  test,
  mock,
  afterEach,
} from "bun:test"

const mockPinoLogger = {
  error: mock(() => {}),
  info: mock(() => {}),
  warn: mock(() => {}),
  debug: mock(() => {}),
  child: () => mockPinoLogger,
}
mock.module("../logger", () => ({
  getLogger: () => mockPinoLogger,
  LogMiddleware: () => {
    return async (c: any, next: () => any) => {
      await next()
    }
  },
}))

process.env.ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??=
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

async function loadSearchModule() {
  return await import(
    `@/search/vespa?dataSourceFileExistence=${Date.now()}-${Math.random()}`
  )
}

describe("checkIfDataSourceFileExistsByNameAndId", () => {
  afterEach(() => {
    mock.restore()
  })

  test("returns true when the file exists in the data source", async () => {
    const { checkIfDataSourceFileExistsByNameAndId } =
      await loadSearchModule()
    global.fetch = mock(async () => {
      return new Response(
        JSON.stringify({
          root: {
            children: [{ id: "child-1", fields: { docId: "doc-1" } }],
          },
        }),
        { status: 200 },
      )
    })

    const exists = await checkIfDataSourceFileExistsByNameAndId(
      "report.pdf",
      "ds-1",
      "owner@example.com",
    )
    expect(exists).toBe(true)
  })

  test("returns false when the file is not found", async () => {
    const { checkIfDataSourceFileExistsByNameAndId } =
      await loadSearchModule()
    global.fetch = mock(async () => {
      return new Response(
        JSON.stringify({ root: { children: [] } }),
        { status: 200 },
      )
    })

    const exists = await checkIfDataSourceFileExistsByNameAndId(
      "missing.pdf",
      "ds-1",
      "owner@example.com",
    )
    expect(exists).toBe(false)
  })

  test("returns false when the search response has no children", async () => {
    const { checkIfDataSourceFileExistsByNameAndId } =
      await loadSearchModule()
    global.fetch = mock(async () => {
      return new Response(JSON.stringify({ root: {} }), { status: 200 })
    })

    const exists = await checkIfDataSourceFileExistsByNameAndId(
      "any.pdf",
      "ds-1",
      "owner@example.com",
    )
    expect(exists).toBe(false)
  })
})
