import { describe, expect, test } from "bun:test"
import { getProviderTypeByModel } from "@/ai/provider/index"

describe("getProviderTypeByModel Structural Integrity (Pure Runtime Verification)", () => {
  test("handles edge case inputs without throwing", () => {
    // Bundle of edge cases: empty, unicode, long strings, special chars
    const edgeCases = [
      "",
      "nonexistent-model-xyz-12345",
      "unicode-模型-🤖-test",
      "a".repeat(1000),
      "model/with/slashes",
      "model:with:colons",
      "model.with.dots",
      " ",
      "\n\t",
      "{}",
      "null",
      "undefined",
    ]
    
    for (const input of edgeCases) {
      expect(() => getProviderTypeByModel(input)).not.toThrow()
    }
  })

  test("returns null or string for any valid string input", () => {
    const result = getProviderTypeByModel("any-model-identifier")
    // Should be either null (not found) or a string (provider type)
    expect(result === null || typeof result === "string").toBe(true)
  })
})

describe("getProviderTypeByModel behavioral regression", () => {
  test("returns null for unmapped model IDs instead of undefined", () => {
    // The buggy version directly accesses ModelToProviderMap[modelId]
    // which returns undefined when key is missing.
    // The fixed version uses getConfiguredProviderType which explicitly returns null.
    const result = getProviderTypeByModel("custom-user-model-not-in-static-map")
    expect(result).toBeNull()
    expect(result).not.toBeUndefined()
  })

  test("handles runtime model IDs with provider prefixes", () => {
    // RuntimeModelId can include provider prefixes or custom formats
    // that aren't in the static Models enum.
    const runtimeModelId = "openai/custom-model-v1"
    const result = getProviderTypeByModel(runtimeModelId)
    
    // Fixed: returns null (attempts config lookup, finds nothing, returns null)
    // Buggy: returns undefined (direct map miss returns undefined)
    expect(result).toBeNull()
  })
})
