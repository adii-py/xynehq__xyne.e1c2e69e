import { describe, expect, test } from "bun:test"
import { getModelConfigurations } from "@/ai/modelConfig"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("getModelConfigurations behavioral regression", () => {
  test("regression Edge Empty", () => {
    const cfg = getModelConfigurations("" as any)
    const affected = ["claude-opus-4-5", "vertex_ai/claude-haiku-4-5@20251001"]
    for (const actualName of affected) {
      const entry = Object.values(cfg).find((c) => c?.actualName === actualName)
      expect(entry?.reasoning).toBe(true)
    }
  })

  test("regression Edge Quote", () => {
    const cfg = getModelConfigurations("\"quoted\"" as any)
    const affected = ["claude-opus-4-5", "vertex_ai/claude-haiku-4-5@20251001"]
    for (const actualName of affected) {
      const entry = Object.values(cfg).find((c) => c?.actualName === actualName)
      expect(entry?.reasoning).toBe(true)
    }
  })

  test("regression Edge Slash", () => {
    const cfg = getModelConfigurations("/path/model" as any)
    const affected = ["claude-opus-4-5", "vertex_ai/claude-haiku-4-5@20251001"]
    for (const actualName of affected) {
      const entry = Object.values(cfg).find((c) => c?.actualName === actualName)
      expect(entry?.reasoning).toBe(true)
    }
  })

  test("regression Edge Space", () => {
    const cfg = getModelConfigurations("   " as any)
    const affected = ["claude-opus-4-5", "vertex_ai/claude-haiku-4-5@20251001"]
    for (const actualName of affected) {
      const entry = Object.values(cfg).find((c) => c?.actualName === actualName)
      expect(entry?.reasoning).toBe(true)
    }
  })

  test("regression Normal", () => {
    const cfg = getModelConfigurations()
    const affected = ["claude-opus-4-5", "vertex_ai/claude-haiku-4-5@20251001"]
    for (const actualName of affected) {
      const entry = Object.values(cfg).find((c) => c?.actualName === actualName)
      expect(entry?.reasoning).toBe(true)
    }
  })

describe("getModelConfigurations coverage paths", () => {
  test("exercises changed behavior path", () => {
    const cfg = getModelConfigurations()
    const affected = ["claude-opus-4-5", "vertex_ai/claude-haiku-4-5@20251001"]
    for (const actualName of affected) {
      const entry = Object.values(cfg).find((c) => c?.actualName === actualName)
      expect(entry?.reasoning).toBe(true)
    }
  })

})

})
