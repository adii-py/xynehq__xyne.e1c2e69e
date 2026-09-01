import { FiltersSchema } from "@/ai/types"
import { describe, expect, test } from "bun:test"

describe("filters schema stable behavior", () => {
  test("parses a complete filter set and preserves every field", () => {
    const parsed = FiltersSchema.parse({
      app: "gmail",
      entity: "mail",
      startTime: "2025-01-01T00:00:00Z",
      endTime: "2025-06-01T00:00:00Z",
      sortDirection: "asc",
      count: 10,
    })
    expect(parsed.app).toBe("gmail")
    expect(parsed.entity).toBe("mail")
    expect(parsed.startTime).toBe("2025-01-01T00:00:00Z")
    expect(parsed.endTime).toBe("2025-06-01T00:00:00Z")
    expect(parsed.sortDirection).toBe("asc")
    expect(parsed.count).toBe(10)
  })

  test("defaults count to 5 when count is omitted", () => {
    const parsed = FiltersSchema.parse({})
    expect(parsed.count).toBe(5)
  })

  test("preserves an explicit zero count and nullable time bounds", () => {
    const parsed = FiltersSchema.parse({
      count: 0,
      startTime: null,
      endTime: null,
    })
    expect(parsed.count).toBe(0)
    expect(parsed.startTime).toBeNull()
    expect(parsed.endTime).toBeNull()
  })
})
