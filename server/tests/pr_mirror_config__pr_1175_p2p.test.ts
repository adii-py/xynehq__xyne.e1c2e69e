import { describe, expect, test } from "bun:test"
import { getSingleMimetypeKeyword } from "@/mime"

// server/mime.ts has no imports and is untouched by the config bug patch, so
// these behavioural checks stay green on both the buggy and fixed trees and
// act as regression (pass-to-pass) guards for unrelated functionality.
describe("suite_p2p_mime", () => {
  test("p2p_mime_csv", () => {
    expect(getSingleMimetypeKeyword("text/csv")).toBe("csv")
  })
  test("p2p_mime_calendar", () => {
    expect(getSingleMimetypeKeyword("text/calendar")).toBe("ics")
  })
})
