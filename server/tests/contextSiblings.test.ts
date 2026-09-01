import {
  constructToolContext,
  cleanContext,
  userContext,
} from "@/ai/context"
import { describe, expect, test } from "bun:test"

describe("context building helpers remain stable", () => {
  test("constructToolContext renders the tool schema, name, and description", () => {
    const schema = JSON.stringify({ name: "string", age: "number" })
    const out = constructToolContext(schema, "createProfile", "Creates a user profile")
    expect(out).toContain("Tool Name: createProfile")
    expect(out).toContain("Tool Description: Creates a user profile")
    expect(out).toContain('- name: "string"')
    expect(out).toContain('- age: "number"')
  })

  test("cleanContext strips vespa highlight tags", () => {
    expect(cleanContext("hello <hi>world</hi> there")).toBe("hello world there")
    expect(cleanContext("no highlight")).toBe("no highlight")
    expect(cleanContext("")).toBe("")
  })

  test("userContext includes identity and timezone details", () => {
    const out = userContext({
      user: {
        name: "Ada Lovelace",
        email: "ada@example.com",
        timeZone: "America/New_York",
      },
      workspace: { name: "Analytical Engines", domain: "example.com" },
    } as any)
    expect(out).toContain("My Name is Ada Lovelace")
    expect(out).toContain("Email: ada@example.com")
    expect(out).toContain("Company: Analytical Engines")
    expect(out).toContain("Company domain: example.com")
    expect(out).toContain("Timezone: America/New_York")
  })
})
