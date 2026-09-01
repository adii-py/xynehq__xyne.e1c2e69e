import { chunkSheetWithHeaders } from "@/sheetChunk"
import { describe, expect, test } from "bun:test"

describe("sheet chunking regression", () => {
  test("preserves dense headers and adds sequential row ids", () => {
    const rows = [
      ["Name", "City", "Age"],
      ["Alice", "NYC", "30"],
      ["Bob", "SF", "40"],
    ]
    const chunks = chunkSheetWithHeaders(rows, { maxChunkSize: 2048 })
    const lines = chunks[0].split("\n")

    expect(lines[0].split("\t")).toEqual(["row_id", "Name", "City", "Age"])
    expect(lines[1].split("\t")).toEqual(["1", "Alice", "NYC", "30"])
    expect(lines[2].split("\t")).toEqual(["2", "Bob", "SF", "40"])
  })

  test("respects the configured max rows per chunk", () => {
    const rows: string[][] = [["A", "B"]]
    for (let i = 0; i < 25; i++) {
      rows.push([`a${i}`, `b${i}`])
    }
    const chunks = chunkSheetWithHeaders(rows, {
      maxRowsPerChunk: 5,
      maxChunkSize: 100000,
    })
    const rowsPerChunk = chunks
      .map((chunk) => chunk.split("\n").length - 1)
      .filter((n) => n > 0)

    expect(chunks.length).toBe(5)
    for (const count of rowsPerChunk) {
      expect(count).toBe(5)
    }
  })
})
