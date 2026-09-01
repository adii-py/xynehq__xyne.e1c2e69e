import { describe, expect, test } from "bun:test"
import {
  getTextFromEventDescription,
  getAttendeesOfEvent,
  getAttachments,
  getUniqueEmails,
  getEventStartTime,
} from "@/integrations/google"

describe("google stable helpers", () => {
  test("getUniqueEmails deduplicates and drops blank entries", () => {
    expect(getUniqueEmails(["alice@x.com", "  ", "bob@y.com", "alice@x.com"])).toEqual(
      ["alice@x.com", "bob@y.com"],
    )
    expect(getUniqueEmails([])).toEqual([])
  })

  test("getAttendeesOfEvent returns structured attendee info", () => {
    const result = getAttendeesOfEvent([
      { email: "alice@x.com", displayName: "Alice" },
      { email: "bob@x.com" },
    ])
    expect(result.attendeesEmails).toEqual(["alice@x.com", "bob@x.com"])
    expect(result.attendeesNames).toEqual(["Alice"])
    expect(result.attendeesInfo).toEqual([
      { email: "alice@x.com", displayName: "Alice" },
      { email: "bob@x.com", displayName: "" },
    ])

    const empty = getAttendeesOfEvent([])
    expect(empty).toEqual({ attendeesInfo: [], attendeesEmails: [], attendeesNames: [] })
  })

  test("getAttachments returns attachment metadata", () => {
    const result = getAttachments([
      { fileId: "abc", title: "report.pdf", mimeType: "application/pdf", fileUrl: "https://x/abc" },
      { title: "notes" },
    ])
    expect(result.attachmentFilenames).toEqual(["report.pdf", "notes"])
    expect(result.attachmentsInfo).toEqual([
      { fileId: "abc", title: "report.pdf", mimeType: "application/pdf", fileUrl: "https://x/abc" },
      { fileId: "", title: "notes", mimeType: "", fileUrl: "" },
    ])
  })

  test("getEventStartTime returns the start timestamp", () => {
    const withDateTime = getEventStartTime({ start: { dateTime: "2024-01-15T10:00:00Z" } } as any)
    expect(withDateTime.isDefaultStartTime).toBe(false)
    expect(withDateTime.startTime).toBe(new Date("2024-01-15T10:00:00Z").getTime())

    const withDate = getEventStartTime({ start: { date: "2024-01-15" } } as any)
    expect(withDate.isDefaultStartTime).toBe(true)
    expect(withDate.startTime).toBe(new Date("2024-01-15").getTime())
  })

  test("getTextFromEventDescription converts html to plain text", () => {
    expect(getTextFromEventDescription("<p>Hello world</p>")).toBe("Hello world")
  })
})
