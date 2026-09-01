import { mock, describe, test, expect } from "bun:test"
import { VespaEventSchema, Apps, CalendarEntity } from "@/search/types"

mock.module("@/server", () => ({ wsConnections: new Map() }))
mock.module("@/queue", () => ({ SaaSQueue: "ingestion-SaaS" }))

const loadGoogle = () => import("@/integrations/google")

const validEvent = {
  docId: "event-1",
  name: "Standup",
  description: "Daily standup",
  url: "https://calendar.google.com/event/1",
  status: "confirmed",
  location: "Room A",
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  app: Apps.GoogleCalendar,
  entity: CalendarEntity.Event,
  creator: { email: "creator@example.com", displayName: "Creator" },
  organizer: { email: "organizer@example.com", displayName: "Organizer" },
  attendees: [{ email: "alice@example.com", displayName: "Alice" }],
  attendeesNames: ["Alice"],
  startTime: 1700000100000,
  endTime: 1700000700000,
  attachmentFilenames: [],
  attachments: [],
  recurrence: [],
  baseUrl: "https://calendar.google.com",
  joiningLink: "",
  permissions: ["organizer@example.com"],
  cancelledInstances: [],
}

describe("event schema: email removed, defaultStartTime added", () => {
  test("an event without an email field and with defaultStartTime is valid", () => {
    const res = VespaEventSchema.safeParse({
      ...validEvent,
      defaultStartTime: false,
    })
    expect(res.success).toBe(true)
  })

  test("an event carrying an email but missing defaultStartTime is rejected", () => {
    const res = VespaEventSchema.safeParse({
      ...validEvent,
      email: "legacy@example.com",
    })
    expect(res.success).toBe(false)
  })

  test("the event schema no longer exposes an email field", () => {
    expect("email" in VespaEventSchema.shape).toBe(false)
  })

  test("the event schema requires a defaultStartTime field", () => {
    expect("defaultStartTime" in VespaEventSchema.shape).toBe(true)
  })
})

describe("attendee emails are exposed for event permissions", () => {
  test("getAttendeesOfEvent returns the attendee email list", async () => {
    const google = await loadGoogle()
    const { attendeesEmails } = google.getAttendeesOfEvent([
      { email: "alice@example.com", displayName: "Alice" },
      { email: "bob@example.com", displayName: "Bob" },
    ])
    expect(attendeesEmails).toEqual(["alice@example.com", "bob@example.com"])
  })

  test("getAttendeesOfEvent returns an empty email list when there are no attendees", async () => {
    const google = await loadGoogle()
    const { attendeesEmails } = google.getAttendeesOfEvent([])
    expect(attendeesEmails).toEqual([])
  })
})

describe("event start time default flag", () => {
  test("a timed event uses its own start time, not a default", async () => {
    const google = await loadGoogle()
    const r = google.getEventStartTime({
      start: { dateTime: "2024-01-01T10:00:00.000Z" },
    })
    expect(r.isDefaultStartTime).toBe(false)
    expect(r.startTime).toBe(Date.parse("2024-01-01T10:00:00.000Z"))
  })

  test("an event with only an all-day date or no start uses a default start time", async () => {
    const google = await loadGoogle()
    expect(
      google.getEventStartTime({ start: { date: "2024-01-01" } })
        .isDefaultStartTime,
    ).toBe(true)
    expect(google.getEventStartTime({}).isDefaultStartTime).toBe(true)
  })
})

describe("unique email set used for permissions", () => {
  test("getUniqueEmails deduplicates and drops blank/whitespace emails", async () => {
    const google = await loadGoogle()
    const emails = google.getUniqueEmails([
      "organizer@example.com",
      "",
      "   ",
      "alice@example.com",
      "organizer@example.com",
    ])
    expect(emails).toEqual(["organizer@example.com", "alice@example.com"])
  })
})
