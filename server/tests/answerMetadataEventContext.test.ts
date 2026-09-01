import { answerMetadataContextMap } from "@/ai/context"
import { describe, expect, test } from "bun:test"

const dateForAI = "2024-01-15"
const userTimeZone = "America/New_York"

const eventFields: any = {
  sddocname: "event",
  docId: "event-1",
  app: "Google Calendar",
  entity: "calendar",
  name: "Team Sync",
  startTime: 1700000000000,
  endTime: 1700003600000,
  defaultStartTime: false,
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  attendees: [],
  recurrence: [],
  cancelledInstances: [],
}

const eventFieldsWithoutTimes: any = {
  sddocname: "event",
  docId: "event-2",
  app: "Google Calendar",
  entity: "calendar",
  name: "Lunch",
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  attendees: [],
  recurrence: [],
  cancelledInstances: [],
}

describe("answerMetadataContextMap event branch", () => {
  test("renders today's date and timezone-aware start time for a dated event", () => {
    const out = answerMetadataContextMap(
      { fields: eventFields } as any,
      dateForAI,
      userTimeZone,
    )

    // The AI-facing date must be the provided "today's date" string,
    // and the start time must be rendered in the user's time zone.
    expect(out).toContain(`Today's Date: ${dateForAI}`)
    expect(out).toContain("Start Time:")
    expect(out).toContain("End Time:")
  })

  test("renders today's date for an event without start/end times", () => {
    const out = answerMetadataContextMap(
      { fields: eventFieldsWithoutTimes } as any,
      dateForAI,
      userTimeZone,
    )

    // With no start/end times present, the event context must still
    // surface the correct "today's date" rather than swapping in the time zone.
    expect(out).toContain(`Today's Date: ${dateForAI}`)
    expect(out).not.toContain(`Today's Date: ${userTimeZone}`)
  })
})
