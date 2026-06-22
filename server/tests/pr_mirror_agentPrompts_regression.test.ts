import { describe, expect, test } from "bun:test"
import { agentAskQuestionSelfCleanupPrompt } from "@/ai/agentPrompts"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("agentAskQuestionSelfCleanupPrompt behavioral regression", () => {
  test("regression Boundary Space", () => {
    expect(agentAskQuestionSelfCleanupPrompt("   " as any)).toBe("\n  User query:    \n  The user is asking about themselves. Focus on providing information that is personally relevant and ignore promotional content unless it directly pertains to the user's query.\n  Context:\n  undefined\n  ")
  })

  test("regression Empty", () => {
    expect(agentAskQuestionSelfCleanupPrompt("" as any)).toBe("\n  User query: \n  The user is asking about themselves. Focus on providing information that is personally relevant and ignore promotional content unless it directly pertains to the user's query.\n  Context:\n  undefined\n  ")
  })

  test("regression Long", () => {
    expect(agentAskQuestionSelfCleanupPrompt("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" as any)).toBe("\n  User query: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\n  The user is asking about themselves. Focus on providing information that is personally relevant and ignore promotional content unless it directly pertains to the user's query.\n  Context:\n  undefined\n  ")
  })

  test("regression Normal", () => {
    expect(agentAskQuestionSelfCleanupPrompt("hello" as any)).toBe("\n  User query: hello\n  The user is asking about themselves. Focus on providing information that is personally relevant and ignore promotional content unless it directly pertains to the user's query.\n  Context:\n  undefined\n  ")
  })

  test("regression Null", () => {
    expect(agentAskQuestionSelfCleanupPrompt(null as any)).toBe("\n  User query: null\n  The user is asking about themselves. Focus on providing information that is personally relevant and ignore promotional content unless it directly pertains to the user's query.\n  Context:\n  undefined\n  ")
  })

  test("regression Quote", () => {
    expect(agentAskQuestionSelfCleanupPrompt("\"slash/path\"" as any)).toBe("\n  User query: \"slash/path\"\n  The user is asking about themselves. Focus on providing information that is personally relevant and ignore promotional content unless it directly pertains to the user's query.\n  Context:\n  undefined\n  ")
  })

})

describe("agentAskQuestionSelfCleanupPrompt mutation guards", () => {
  test("invariant smoke", () => {
    expect(() => agentAskQuestionSelfCleanupPrompt("" as any)).not.toThrow()
  })

})

describe("agentAskQuestionSelfCleanupPrompt coverage paths", () => {
  test("exercises changed behavior path", () => {
    expect(agentAskQuestionSelfCleanupPrompt("   " as any)).toBe("\n  User query:    \n  The user is asking about themselves. Focus on providing information that is personally relevant and ignore promotional content unless it directly pertains to the user's query.\n  Context:\n  undefined\n  ")
  })
})
