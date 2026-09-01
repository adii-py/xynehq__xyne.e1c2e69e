import { describe, expect, test } from "bun:test"
import { expandSheetIds, replaceSheetIndex } from "@/search/utils"

describe("expandSheetIds", () => {
  test("returns the id unchanged when it has no sheet suffix", () => {
    expect(expandSheetIds("doc123")).toEqual(["doc123"])
  })

  test("expands a sheet id into one id per sheet index", () => {
    expect(expandSheetIds("doc123_sheet_3")).toEqual([
      "doc123_sheet_0",
      "doc123_sheet_1",
      "doc123_sheet_2",
    ])
  })
})

describe("replaceSheetIndex", () => {
  test("replaces the sheet index when the id carries a sheet suffix", () => {
    expect(replaceSheetIndex("doc123_sheet_2", 5)).toBe("doc123_sheet_5")
  })

  test("returns the id unchanged when it has no sheet suffix", () => {
    expect(replaceSheetIndex("doc123", 5)).toBe("doc123")
  })
})
