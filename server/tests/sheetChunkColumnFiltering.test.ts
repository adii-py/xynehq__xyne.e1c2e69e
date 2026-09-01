import { chunkSheetWithHeaders } from "@/sheetChunk"
import { describe, expect, test } from "bun:test"

describe("sheet chunk column filtering", () => {
  test("drops completely empty columns during sheet ingestion", () => {
    const rows = [
      ["Name", "", "Age"],
      ["Alice", "", "30"],
      ["Bob", "", "40"],
    ]
    const chunks = chunkSheetWithHeaders(rows, { maxChunkSize: 2048 })
    const header = chunks[0].split("\n")[0].split("\t")
    const firstDataRow = chunks[0].split("\n")[1].split("\t")

    // The empty middle column must not leak into the ingested output
    expect(header).toEqual(["row_id", "Name", "Age"])
    expect(firstDataRow).toEqual(["1", "Alice", "30"])
  })

  test("drops sparse columns with less than 5% non-empty cells", () => {
    const rows: string[][] = [["Name", "Notes", "City"]]
    for (let i = 0; i < 40; i++) {
      rows.push([`P${i}`, i === 0 ? "x" : "", `City${i}`])
    }
    const chunks = chunkSheetWithHeaders(rows, { maxChunkSize: 5000 })
    const header = chunks[0].split("\n")[0].split("\t")
    const firstDataRow = chunks[0].split("\n")[1].split("\t")

    // The sparse "Notes" column (single fill across 40 rows) is filtered out
    expect(header).toEqual(["row_id", "Name", "City"])
    expect(firstDataRow).toEqual(["1", "P0", "City0"])
  })

  test("caps ingested sheets at 100 columns", () => {
    const headerRow = Array.from({ length: 120 }, (_, i) => `Col${i}`)
    const dataRow = Array.from({ length: 120 }, (_, i) => `v${i}`)
    const chunks = chunkSheetWithHeaders([headerRow, dataRow], {
      maxChunkSize: 100000,
    })
    const header = chunks[0].split("\n")[0].split("\t")

    // row_id + first 100 columns are retained, the rest are dropped
    expect(header.length).toBe(101)
    expect(header[1]).toBe("Col0")
    expect(header[100]).toBe("Col99")
  })
})
