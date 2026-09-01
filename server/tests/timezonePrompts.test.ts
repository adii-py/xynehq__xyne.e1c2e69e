import { describe, expect, test } from "bun:test"
import { userContext } from "@/ai/context"

const workspace = { name: "Acme Inc", domain: "acme.com" } as any
const baseUser = { name: "Alice", email: "alice@acme.com" } as any

describe("userContext renders date and time in the user's timezone", () => {
  test("formats the current date and time for the user's timezone", () => {
    const user = { ...baseUser, timeZone: "Australia/Sydney" }
    const expectedDate = new Date().toLocaleDateString("en-US", {
      timeZone: "Australia/Sydney",
    })
    const expectedTime = new Date().toLocaleTimeString("en-US", {
      timeZone: "Australia/Sydney",
    })
    const ctx = userContext({ user, workspace })

    expect(ctx).toContain(`Today is: ${expectedDate}`)
    expect(ctx).toContain(`Current Time: ${expectedTime}`)
    expect(ctx).toContain("Timezone: Australia/Sydney")
  })

  test("applies a second, distinct timezone for date and time", () => {
    const user = { ...baseUser, timeZone: "America/New_York" }
    const expectedDate = new Date().toLocaleDateString("en-US", {
      timeZone: "America/New_York",
    })
    const expectedTime = new Date().toLocaleTimeString("en-US", {
      timeZone: "America/New_York",
    })
    const ctx = userContext({ user, workspace })

    expect(ctx).toContain(`Today is: ${expectedDate}`)
    expect(ctx).toContain(`Current Time: ${expectedTime}`)
    expect(ctx).toContain("Timezone: America/New_York")
  })

  test("falls back to a default timezone when the user has none configured", () => {
    const user = { ...baseUser, timeZone: undefined }
    const expectedDate = new Date().toLocaleDateString("en-US", {
      timeZone: "Asia/Kolkata",
    })
    const expectedTime = new Date().toLocaleTimeString("en-US", {
      timeZone: "Asia/Kolkata",
    })
    const ctx = userContext({ user, workspace })

    expect(ctx).toContain("Timezone: Asia/Kolkata")
    expect(ctx).toContain(`Today is: ${expectedDate}`)
    expect(ctx).toContain(`Current Time: ${expectedTime}`)
  })
})
