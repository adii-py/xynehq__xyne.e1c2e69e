import { describe, expect, test, mock } from "bun:test"

// Isolate heavyweight integration modules so the google integration can be
// imported in a unit-test environment without a live postgres or server.
const encKey = "AI5IRhqW02+6jQE9KmnB2ArbnfeyHCFeh0KEiwMjPZ0="
process.env.ENCRYPTION_KEY = encKey
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY = encKey

mock.module("@/server", () => ({ wsConnections: new Map() }))
mock.module("@/db/client", () => ({ db: {} }))

const {
  cleanSheetAndGetValidRows,
  getAllSheetsFromSpreadSheet,
  getSheetsListFromOneSpreadsheet,
} = await import("@/integrations/google")

const SHEETS_MIME = "application/vnd.google-apps.spreadsheet"

// A minimal fake sheets client driving only spreadsheets.get and values.get.
const makeSheetsClient = (opts: {
  spreadsheetSheets?: Array<{ sheetId?: number; title?: string; sheetType?: string }>
  values?: Record<string, string[][]>
}) => {
  const values = opts.values ?? {}
  return {
    spreadsheets: {
      get: async () => ({
        data: { sheets: (opts.spreadsheetSheets ?? []).map((p) => ({ properties: p })) },
      }),
      values: {
        get: async (req: { range: string; spreadsheetId: string }) => {
          const title = req.range.replace(/'/g, "")
          return { data: { values: values[title] ?? [] } }
        },
      },
    },
  }
}

const makeSpreadsheet = (overrides: Record<string, unknown> = {}) => ({
  id: "sp123",
  name: "Quarterly Report",
  webViewLink: "https://docs.google.com/spreadsheets/d/sp123",
  mimeType: SHEETS_MIME,
  owners: [{ displayName: "Owner", emailAddress: "owner@example.com", photoLink: "ph" }],
  ...overrides,
})

describe("Google Sheets ingestion helpers", () => {
  test("cleans and validates sheet rows", () => {
    // Rows with no populated cell are dropped
    expect(
      cleanSheetAndGetValidRows([
        ["Name", "Age"],
        ["", ""],
        ["", "  "],
        ["Alice", "30"],
      ]),
    ).toEqual([
      ["Name", "Age"],
      ["Alice", "30"],
    ])

    // Short rows are padded with empty cells to the widest row
    expect(
      cleanSheetAndGetValidRows([
        ["Name", "Age", "City"],
        ["Alice"],
        ["Bob", "40", "Paris"],
      ]),
    ).toEqual([
      ["Name", "Age", "City"],
      ["Alice", "", ""],
      ["Bob", "40", "Paris"],
    ])

    // A single header-only row is not enough to index
    expect(cleanSheetAndGetValidRows([["Header", "Column"]])).toEqual([])

    // Entirely empty data produces no rows
    expect(cleanSheetAndGetValidRows([[""], [""]])).toEqual([])
  })

  test("only ingests GRID sheets and fetches their values", async () => {
    const valueCalls: string[] = []
    const sheets = {
      spreadsheets: {
        values: {
          get: async (req: { range: string; spreadsheetId: string }) => {
            valueCalls.push(req.range)
            return { data: { values: [["a", "b"]] } }
          },
        },
      },
    }
    const spreadsheet = {
      sheets: [
        { properties: { sheetId: 0, title: "Data", sheetType: "GRID" } },
        { properties: { sheetId: 1, title: "Chart", sheetType: "OBJECT" } },
        { properties: { sheetId: 2, title: "More", sheetType: "GRID" } },
      ],
    }

    const result = await getAllSheetsFromSpreadSheet(sheets, spreadsheet, "sp123")
    expect(result.map((s: any) => s.sheetTitle)).toEqual(["Data", "More"])
    expect(result.map((s: any) => s.sheetId)).toEqual([0, 2])
    expect(valueCalls).toEqual(["'Data'", "'More'"])
  })

  test("splits a spreadsheet into one indexed document per sheet with metadata", async () => {
    const sheets = makeSheetsClient({
      spreadsheetSheets: [
        { sheetId: 0, title: "Products", sheetType: "GRID" },
        { sheetId: 1, title: "Notes", sheetType: "GRID" },
      ],
      values: {
        Products: [
          ["Name", "Price"],
          ["Widget", "10"],
        ],
        Notes: [
          ["Note", "Detail"],
          ["Meeting", "Q3"],
        ],
      },
    })
    const spreadsheet = makeSpreadsheet()

    const docs = await getSheetsListFromOneSpreadsheet(sheets, {}, spreadsheet)

    expect(docs).toHaveLength(2)
    expect(docs[0].docId).toBe("sp123_0")
    expect(docs[1].docId).toBe("sp123_1")

    // First sheet carries the spreadsheet id and total sheet count
    const firstMeta = JSON.parse(docs[0].metadata)
    expect(firstMeta.spreadsheetId).toBe("sp123")
    expect(firstMeta.totalSheets).toBe(2)
    // Second sheet does not embed spreadsheet-level metadata
    expect(JSON.parse(docs[1].metadata).spreadsheetId).toBeUndefined()

    // Textual cells are indexed while numerical cells are excluded
    expect(docs[0].chunks.join(" ")).toContain("Widget")
    expect(docs[0].chunks.join(" ")).not.toContain("10")
    expect(docs[0].title).toBe("Quarterly Report")
    expect(docs[0].entity).toBe("sheets")
  })

  test("indexes oversized sheets with empty content and skips header-only sheets", async () => {
    const bigRows: string[][] = []
    for (let i = 0; i < 3001; i++) bigRows.push([`hdr${i}`, "value"])

    const sheets = makeSheetsClient({
      spreadsheetSheets: [
        { sheetId: 0, title: "Big", sheetType: "GRID" },
        { sheetId: 1, title: "HeaderOnly", sheetType: "GRID" },
      ],
      values: {
        Big: bigRows,
        HeaderOnly: [["only", "header"]],
      },
    })
    const spreadsheet = makeSpreadsheet({ id: "spBig" })

    const docs = await getSheetsListFromOneSpreadsheet(sheets, {}, spreadsheet)

    // Header-only sheet is skipped entirely
    expect(docs).toHaveLength(1)
    expect(docs[0].docId).toBe("spBig_0")
    // Oversized sheet is still indexed but with empty content
    expect(docs[0].chunks).toEqual([])
  })
})
