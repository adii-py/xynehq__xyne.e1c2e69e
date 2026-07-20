import { describe, expect, test } from "bun:test"
import { createSyntheticDocFromChatMemory } from "@/api/chat/document-memory"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("createSyntheticDocFromChatMemory behavioral regression", () => {
  test("regression Boundary Space", () => {
    expect(() => createSyntheticDocFromChatMemory("   " as any)).toThrow("undefined is not an object (evaluating 'options.toolCallId')")
  })

  test("regression Empty", () => {
    expect(() => createSyntheticDocFromChatMemory("" as any)).toThrow("undefined is not an object (evaluating 'options.toolCallId')")
  })

  test("regression Long", () => {
    expect(() => createSyntheticDocFromChatMemory("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" as any)).toThrow("undefined is not an object (evaluating 'options.toolCallId')")
  })

  test("regression Normal", () => {
    expect(() => createSyntheticDocFromChatMemory("hello" as any)).toThrow("undefined is not an object (evaluating 'options.toolCallId')")
  })

  test("regression Null", () => {
    expect(() => createSyntheticDocFromChatMemory(null as any)).toThrow("undefined is not an object (evaluating 'options.toolCallId')")
  })

  test("regression Quote", () => {
    expect(() => createSyntheticDocFromChatMemory("\"slash/path\"" as any)).toThrow("undefined is not an object (evaluating 'options.toolCallId')")
  })

})

describe("createSyntheticDocFromChatMemory mutation guards", () => {
  test("invariant smoke", () => {
    expect(() => createSyntheticDocFromChatMemory("" as any)).not.toThrow()
  })

})

describe("createSyntheticDocFromChatMemory coverage paths", () => {
  test("exercises changed behavior path", () => {
    expect(() => createSyntheticDocFromChatMemory("   " as any)).toThrow("undefined is not an object (evaluating 'options.toolCallId')")
  })
})
