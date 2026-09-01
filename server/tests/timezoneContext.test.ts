import { describe, expect, test } from "bun:test"
import { answerContextMap } from "@/ai/context"

const fmt = (ts: number, timezone: string) =>
  new Date(ts).toLocaleString("en-US", { timeZone: timezone })

describe("schema context uses the user's timezone and date context", () => {
  test("file schema 'Created' timestamp is rendered in the user's timezone", () => {
    const createdAt = Date.UTC(2023, 10, 14, 22, 13, 20) // 2023-11-14 22:13:20 UTC
    const searchResult: any = {
      relevance: 0.95,
      fields: {
        sddocname: "file",
        app: "gmail",
        entity: "file",
        title: "Quarterly Report",
        metadata: { parents: [] },
        createdAt,
      },
    }
    const userMetadata = {
      userTimezone: "America/New_York",
      dateForAI: "2025-01-01",
    }
    const ctx = answerContextMap(searchResult, userMetadata)
    // The absolute time must be presented in the user's timezone, not server local.
    expect(ctx).toContain(`(${fmt(createdAt, "America/New_York")})`)
    expect(ctx).not.toContain(`(${fmt(createdAt, "UTC")})`)
  })

  test("event schema renders 'Today's Date' from the user date context", () => {
    const startTime = Date.UTC(2023, 10, 14, 22, 13, 20)
    const endTime = Date.UTC(2023, 10, 14, 23, 13, 20)
    const searchResult: any = {
      relevance: 0.8,
      fields: {
        sddocname: "event",
        app: "gmail",
        entity: "event",
        name: "Board Sync",
        createdAt: startTime,
        startTime,
        endTime,
        defaultStartTime: false,
      },
    }
    const userMetadata = {
      userTimezone: "America/New_York",
      dateForAI: "2025-03-10",
    }
    const ctx = answerContextMap(searchResult, userMetadata)
    expect(ctx).toContain("Today's Date: 2025-03-10")
    expect(ctx).toContain(`(${fmt(startTime, "America/New_York")})`)
  })

  test("event schema uses the user timezone for a different timezone", () => {
    const startTime = Date.UTC(2023, 10, 14, 22, 13, 20)
    const searchResult: any = {
      relevance: 0.8,
      fields: {
        sddocname: "event",
        app: "gmail",
        entity: "event",
        name: "Standup",
        createdAt: startTime,
        startTime,
        endTime: startTime + 3600_000,
        defaultStartTime: false,
      },
    }
    const userMetadata = {
      userTimezone: "Asia/Kolkata",
      dateForAI: "2025-03-10",
    }
    const ctx = answerContextMap(searchResult, userMetadata)
    expect(ctx).toContain(`(${fmt(startTime, "Asia/Kolkata")})`)
  })

  test("mail schema 'Sent' timestamp is rendered in the user's timezone", () => {
    const timestamp = Date.UTC(2023, 5, 1, 9, 30, 0) // 2023-06-01 09:30:00 UTC
    const searchResult: any = {
      relevance: 0.7,
      fields: {
        sddocname: "mail",
        app: "gmail",
        entity: "mail",
        subject: "Hello",
        from: "alice@example.com",
        to: ["bob@example.com"],
        timestamp,
      },
    }
    const userMetadata = {
      userTimezone: "America/Los_Angeles",
      dateForAI: "2025-06-01",
    }
    const ctx = answerContextMap(searchResult, userMetadata)
    expect(ctx).toContain(`(${fmt(timestamp, "America/Los_Angeles")})`)
    expect(ctx).not.toContain(`(${fmt(timestamp, "UTC")})`)
  })
})
