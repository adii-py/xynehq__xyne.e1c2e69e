import { describe, expect, test } from "bun:test"
import { askQuestionSelfCleanupPrompt } from "@/ai/prompts"

// Required env vars for test environment
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("askQuestionSelfCleanupPrompt Structural Integrity (Pure Runtime Verification)", () => {
  test("handles edge case inputs without throwing", () => {
    // Empty strings
    const emptyResult = askQuestionSelfCleanupPrompt("", "")
    expect(typeof emptyResult).toBe("string")
    
    // Unicode characters including emoji and international text
    const unicodeResult = askQuestionSelfCleanupPrompt(
      "查询关于café résumé naïve",
      "上下文包含 🎉 emoji ñoño 日本語"
    )
    expect(typeof unicodeResult).toBe("string")
    expect(unicodeResult).toContain("查询关于café résumé naïve")
    expect(unicodeResult).toContain("上下文包含 🎉 emoji ñoño 日本語")
    
    // Very long input should not break
    const longQuery = "a".repeat(5000)
    const longContext = "b".repeat(5000)
    const longResult = askQuestionSelfCleanupPrompt(longQuery, longContext)
    expect(typeof longResult).toBe("string")
    expect(longResult).toContain(longQuery)
    expect(longResult).toContain(longContext)
  })

  test("returns string containing query and context", () => {
    const query = "What is my schedule today?"
    const context = "Meeting at 2pm with team"
    const result = askQuestionSelfCleanupPrompt(query, context)
    
    expect(typeof result).toBe("string")
    expect(result.length).toBeGreaterThan(0)
    expect(result).toContain(query)
    expect(result).toContain(context)
  })

  test("preserves special characters and formatting in inputs", () => {
    const query = "Test with \"quotes\" and 'apostrophes' and $pecial chars!"
    const context = "Line 1\nLine 2\tTabbed [brackets]"
    const result = askQuestionSelfCleanupPrompt(query, context)
    
    expect(result).toContain("\"quotes\"")
    expect(result).toContain("'apostrophes'")
    expect(result).toContain("$pecial")
    expect(result).toContain("Line 1")
    expect(result).toContain("Line 2")
    expect(result).toContain("[brackets]")
  })

  test("handles single character inputs", () => {
    const result = askQuestionSelfCleanupPrompt("?", "!")
    expect(typeof result).toBe("string")
    expect(result).toContain("?")
    expect(result).toContain("!")
  })
})

describe("askQuestionSelfCleanupPrompt behavioral regression", () => {
  test("includes self-query detection guidance", () => {
    const query = "What did I work on last week?"
    const context = "Some work items from previous weeks"
    const result = askQuestionSelfCleanupPrompt(query, context)
    
    // Fixed version contains self-query guidance that was removed in bug
    expect(result).toContain("The user is asking about themselves")
  })

  test("includes personal relevance focus instruction", () => {
    const query = "Show my recent documents"
    const context = "Various documents including shared and personal files"
    const result = askQuestionSelfCleanupPrompt(query, context)
    
    // Fixed version emphasizes personal relevance
    expect(result).toContain("personally relevant")
  })

  test("includes promotional content filtering instruction", () => {
    const query = "Find my emails from yesterday"
    const context = "Inbox contents including newsletters and promotions"
    const result = askQuestionSelfCleanupPrompt(query, context)
    
    // Fixed version instructs to ignore promotional content
    expect(result).toContain("promotional content")
    expect(result).toContain("ignore")
  })
})
