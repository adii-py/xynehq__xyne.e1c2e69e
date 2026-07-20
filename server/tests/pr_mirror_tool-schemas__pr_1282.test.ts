import { describe, expect, test } from "bun:test"
import { getToolSchema } from "@/api/chat/tool-schemas"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("getToolSchema behavioral regression", () => {
  test("regression Tool Searchchathistory", () => {
    const _result = getToolSchema("searchChatHistory" as any)
    expect(_result).toBeDefined()
    expect(_result!.description).toContain("Only a limited recent window of messages is provided in context")
  })

})

describe("getToolSchema mutation guards", () => {
  test("invariant Boundary Space", () => {
    expect(getToolSchema("   " as any)).toBeUndefined()
  })

  test("invariant Branch False", () => {
    expect(getToolSchema(false as any)).toBeUndefined()
  })

  test("invariant Branch Null", () => {
    expect(getToolSchema(null as any)).toBeUndefined()
  })

})

describe("getToolSchema coverage paths", () => {
  test("exercises changed behavior path", () => {
    const _result = getToolSchema("searchChatHistory" as any)
    expect(_result).toBeDefined()
    expect(_result!.description).toContain("Only a limited recent window of messages is provided in context")
  })
})
