import { describe, expect, test } from "bun:test"
import { modelDetailsMap } from "@/ai/mappers"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("modelDetailsMap behavioral regression", () => {
  test("regression Config No Args", () => {
    const _cfg = modelDetailsMap
    expect(_cfg).toBeDefined()
    expect(_cfg).not.toHaveProperty("undefined")
  })

  test("regression Normal", () => {
    const _cfg = modelDetailsMap
    expect(_cfg).toBeDefined()
    expect(_cfg).not.toHaveProperty("undefined")
  })

  test("regression Branch Null", () => {
    const _cfg = (modelDetailsMap as any)[null as any]
    expect(_cfg).toBeDefined()
    expect(_cfg).not.toHaveProperty("undefined")
  })

})

describe("modelDetailsMap edge cases", () => {
  test("edge Edge Json Missing", () => {
    expect((modelDetailsMap as any)["{}" as any]).toBeUndefined()
  })

  test("edge Edge Json Nested", () => {
    expect((modelDetailsMap as any)["{\"a\":{\"b\":1}}" as any]).toBeUndefined()
  })

  test("edge Edge Json Null", () => {
    expect((modelDetailsMap as any)["null" as any]).toBeUndefined()
  })

})

describe("modelDetailsMap mutation guards", () => {
  test("invariant Branch False", () => {
    expect((modelDetailsMap as any)[false as any]).toBeUndefined()
  })

  test("invariant Branch True", () => {
    expect((modelDetailsMap as any)[true as any]).toBeUndefined()
  })

})
