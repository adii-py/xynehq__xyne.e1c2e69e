import { describe, expect, test } from "bun:test"
import { getProviderTypeByModel } from "@/ai/provider/index"
import { isDeepResearchModel, modelDetailsMap } from "@/ai/mappers"
import { normalizeQuery, extractKeywords } from "@/api/chat/pi-mono/tool-event-mapper/query-utils"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("query utils normalizeQuery expands contractions", () => {
    expect(normalizeQuery("What's the status?" as any)).toContain("what is")
  })

  test("query utils normalizeQuery strips punctuation", () => {
    expect(normalizeQuery("hello, world!" as any)).toMatch(/^hello world$/)
  })

})

describe("unaffected business invariants", () => {
  test("mapper stable provider routing unchanged", () => {
    expect(getProviderTypeByModel(Models.Gpt_4o)).toBe(AIProviders.OpenAI)
  })

  test("mapper modelDetailsMap cost stable for gpt-4o", () => {
    const cost = modelDetailsMap[Models.Gpt_4o]?.cost?.onDemand
    expect(cost?.pricePerThousandInputTokens).toBeGreaterThan(0)
    expect(cost?.pricePerThousandOutputTokens).toBeGreaterThan(0)
  })

  test("stable provider routing unchanged", () => {
    expect(getProviderTypeByModel(Models.Gpt_4o)).toBe(AIProviders.OpenAI)
  })

})
