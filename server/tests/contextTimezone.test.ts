import { answerContextMap } from "@/ai/context"
import { describe, expect, test } from "bun:test"

// A fixed epoch timestamp in milliseconds (2023-11-14T22:13:20Z).
const EPOCH_TS = 1700000000000

const fileResult: any = {
  id: "file-1",
  relevance: 0.9,
  fields: {
    sddocname: "file",
    app: "google_drive",
    entity: "file",
    title: "quarterly-report.pdf",
    createdAt: EPOCH_TS,
    updatedAt: EPOCH_TS,
    metadata: {},
  },
}

const mailResult: any = {
  id: "mail-1",
  relevance: 0.9,
  fields: {
    sddocname: "mail",
    app: "gmail",
    entity: "email",
    timestamp: EPOCH_TS,
    subject: "Welcome aboard",
    from: "hr@example.com",
    to: ["me@example.com"],
  },
}

const eventResult: any = {
  id: "event-1",
  relevance: 0.9,
  fields: {
    sddocname: "event",
    app: "google_calendar",
    entity: "event",
    name: "Weekly sync",
    description: "Planning session",
    baseUrl: "https://calendar.example.com/event/1",
    status: "confirmed",
    location: "Conference Room A",
    startTime: EPOCH_TS,
    endTime: EPOCH_TS,
    defaultStartTime: false,
  },
}

const kolkataTime = new Date(EPOCH_TS).toLocaleString("en-US", {
  timeZone: "Asia/Kolkata",
})
const nyTime = new Date(EPOCH_TS).toLocaleString("en-US", {
  timeZone: "America/New_York",
})

describe("schema context honors the user's timezone", () => {
  test("file schema renders timestamps in the user's timezone", () => {
    const context = answerContextMap(
      fileResult,
      { userTimezone: "Asia/Kolkata", dateForAI: "2023-12-01" },
      0,
      true,
    )
    expect(context).toContain(`Created: `)
    // Rendered in the user's timezone, not the server-local timezone.
    expect(context).toContain(kolkataTime)
    expect(context).not.toContain(nyTime)
  })

  test("mail schema renders the sent timestamp in the user's timezone", () => {
    const context = answerContextMap(
      mailResult,
      { userTimezone: "America/New_York", dateForAI: "2023-12-01" },
      0,
      true,
    )
    expect(context).toContain(`Sent: `)
    expect(context).toContain(nyTime)
    expect(context).not.toContain(kolkataTime)
  })

  test("event schema uses the user's date context and timezone", () => {
    const context = answerContextMap(eventResult, {
      userTimezone: "America/New_York",
      dateForAI: "2024-01-15",
    })
    // The user-provided date context is honored instead of the current date.
    expect(context).toContain(`Today's Date: 2024-01-15`)
    expect(context).toContain(nyTime)
    expect(context).not.toContain(kolkataTime)
  })
})
