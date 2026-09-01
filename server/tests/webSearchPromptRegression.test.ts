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

const callWebSearch = (
  userCtx: string,
  params: ModelParams,
): string | undefined => {
  try {
    webSearchQuestion("Where are you located?", userCtx, params)
  } catch {
    // Provider selection is not configured in the test environment; the
    // system prompt is built before that, so we inspect the mutated params.
  }
  return params.systemPrompt
}

describe("webSearchQuestion stable regression behavior", () => {
  test("enables the webSearch flag on the request params", () => {
    const params: ModelParams = { modelId: "test-model" as string }
    callWebSearch("User is in Chicago, USA", params)

    expect(params.webSearch).toBe(true)
  })

  test("respects a caller-provided system prompt instead of overwriting it", () => {
    const customPrompt = "Custom system prompt supplied by the caller."
    const params: ModelParams = {
      modelId: "test-model" as string,
      systemPrompt: customPrompt,
    }
    const systemPrompt = callWebSearch("User is in Chicago, USA", params)

    expect(systemPrompt).toBe(customPrompt)
  })
})
