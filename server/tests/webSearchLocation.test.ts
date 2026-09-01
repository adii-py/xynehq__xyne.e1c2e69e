import { describe, expect, test } from "bun:test"
import type { ModelParams } from "@/ai/types"

// The provider module transitively loads the DB schema, which requires an
// encryption key. Provide a valid test key before importing it.
process.env.ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY ?? "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY =
  process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??
  "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE="

const { webSearchQuestion } = await import("@/ai/provider")

/**
 * When web search runs, the user's context (location/timezone) must be
 * surfaced in the system prompt given to the model so results can be
 * localized to the user. These tests exercise the public webSearchQuestion
 * seam and assert on the system prompt it builds.
 */
const callWebSearch = (
  userCtx: string,
  params: ModelParams,
): string | undefined => {
  try {
    webSearchQuestion("What are the business hours?", userCtx, params)
  } catch {
    // Provider selection is not configured in the test environment; the
    // system prompt is built before that, so we inspect the mutated params.
  }
  return params.systemPrompt
}

describe("webSearchQuestion user-location awareness", () => {
  test("includes the user's location and timezone context in the system prompt", () => {
    const params: ModelParams = { modelId: "test-model" as string }
    const systemPrompt = callWebSearch(
      "User is in New York, USA. Timezone: America/New_York",
      params,
    )

    expect(systemPrompt).toBeDefined()
    expect(systemPrompt).toContain("New York, USA")
    expect(systemPrompt).toContain("America/New_York")
  })

  test("instructs the model to consider the user's timezone for time-sensitive searches", () => {
    const params: ModelParams = { modelId: "test-model" as string }
    const systemPrompt = callWebSearch(
      "User is in New York, USA. Timezone: America/New_York",
      params,
    )

    expect(systemPrompt).toBeDefined()
    expect(systemPrompt).toContain("timezone")
    expect(systemPrompt).toContain("current time")
    expect(systemPrompt).toContain("business hours")
  })

  test("applies different user locales to the web search system prompt", () => {
    const params: ModelParams = { modelId: "test-model" as string }
    const systemPrompt = callWebSearch(
      "User is in Tokyo, Japan. Timezone: Asia/Tokyo",
      params,
    )

    expect(systemPrompt).toBeDefined()
    expect(systemPrompt).toContain("Tokyo, Japan")
    expect(systemPrompt).toContain("Asia/Tokyo")
  })
})
