import { describe, expect, test } from "bun:test"
import * as XLSX from "xlsx"
import { getGmailSpreadsheetSheets } from "@/integrations/google/worker-utils"

// Utility to build a gmail mock client returning a spreadsheet attachment
function mockGmailWithSheet(buf: Buffer) {
  return {
    users: {
      messages: {
        attachments: {
          get: async () => ({ data: { data: buf.toString("base64") } }),
        },
      },
    },
  } as any
}

const SPREADSHEET_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

function buildWorkbook(rows: number, extraSheets: Array<[string, any[][]]> = []) {
  const wb = XLSX.utils.book_new()
  const bigRows: any[][] = []
  for (let i = 0; i < rows; i++) bigRows.push([`header${i}`, "data"])
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(bigRows), "Big")
  for (const [name, data] of extraSheets) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), name)
  }
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" })
}

async function fetchSheetData(buf: Buffer) {
  return getGmailSpreadsheetSheets(
    mockGmailWithSheet(buf),
    {
      messageId: "m1",
      attachmentId: "a1",
      filename: "report.xlsx",
      size: { value: buf.length },
      mimeType: SPREADSHEET_MIME,
    },
    {} as any,
  )
}

describe("getGmailSpreadsheetSheets row-limit handling", () => {
  test("a later valid sheet is still indexed when an earlier sheet exceeds the row limit", async () => {
    const buf = buildWorkbook(3001, [
      ["Small", [["Name", "Age"], ["Alice", "30"]]],
    ])
    const res = await fetchSheetData(buf)
    expect(res).not.toBeNull()
    expect(res!.some((s) => s.sheetName === "Small")).toBe(true)
    expect(res!.some((s) => s.sheetName === "Big")).toBe(false)
  })

  test("an earlier valid sheet is not discarded when a later sheet exceeds the row limit", async () => {
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([
        ["Product", "Price"],
        ["Widget", "10"],
      ]),
      "First",
    )
    const bigRows: any[][] = []
    for (let i = 0; i < 3001; i++) bigRows.push([`header${i}`, "data"])
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(bigRows), "Huge")
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" })

    const res = await fetchSheetData(buf)
    expect(res).not.toBeNull()
    expect(res!.some((s) => s.sheetName === "First")).toBe(true)
    expect(res!.some((s) => s.sheetName === "Huge")).toBe(false)
  })
})
