import { describe, expect, test } from "bun:test"
import { askQuestionInputTokenCount } from "@/ai/provider/index"

describe("askQuestionInputTokenCount Structural Integrity (Pure Runtime Verification)", () => {
  test("handles edge case inputs without throwing", () => {
    // Empty strings
    expect(() => askQuestionInputTokenCount("", "")).not.toThrow()
    expect(() => askQuestionInputTokenCount("query", "")).not.toThrow()
    expect(() => askQuestionInputTokenCount("", "context")).not.toThrow()

    // Unicode content
    expect(() => askQuestionInputTokenCount("日本語テスト", "")).not.toThrow()
    expect(() => askQuestionInputTokenCount("🚀 emoji test 🎉", "unicode: ñ, é, 中文")).not.toThrow()

    // Very long inputs
    const longQuery = "a".repeat(10000)
    const longContext = "b".repeat(50000)
    expect(() => askQuestionInputTokenCount(longQuery, longContext)).not.toThrow()

    // Special characters and newlines
    expect(() => askQuestionInputTokenCount("line1\nline2\t\"quoted\"", "{ \"json\": true }")).not.toThrow()
  })

  test("returns positive integer token counts for all inputs", () => {
    const testCases = [
      ["hello", "world"],
      ["", ""],
      ["short", ""],
      ["", "some context here"],
      ["query with 🎨 unicode", "context with ñ special chars"],
    ] as const

    for (const [query, context] of testCases) {
      const result = askQuestionInputTokenCount(query, context)
      expect(typeof result).toBe("number")
      expect(Number.isFinite(result)).toBe(true)
      expect(result).toBeGreaterThanOrEqual(0)
      expect(Number.isInteger(result)).toBe(true)
    }
  })
})

describe("askQuestionInputTokenCount behavioral regression", () => {
  test("empty context should include system prompt in token count, not use character heuristic", () => {
    // The buggy code uses Math.ceil(query.length / 4) for empty context
    // which significantly underestimates compared to proper tokenization including system prompt
    
    const query = "Explain quantum computing in simple terms"
    
    // Get actual token count
    const tokenCount = askQuestionInputTokenCount(query, "")
    
    // The buggy heuristic would be: Math.ceil(41 / 4) = 11
    // But proper tokenization with system prompt should be much higher (>50 tokens)
    // This test verifies we're NOT using the buggy heuristic
    
    const buggyHeuristicEstimate = Math.ceil(query.length / 4)
    
    // The fix should tokenize properly including system prompt + user prefix
    // which results in significantly more tokens than the buggy heuristic
    expect(tokenCount).toBeGreaterThan(buggyHeuristicEstimate * 2)
  })

  test("non-empty context should include system prompt and user role prefix in token count", () => {
    // The buggy code removes "user" + askQuestionSystemPrompt from the tokenized string
    // causing systematic under-counting
    
    const query = "What is the capital of France?"
    const context = "France is a country in Europe. Its capital is Paris."
    
    const tokenCount = askQuestionInputTokenCount(query, context)
    
    // Calculate what the buggy version would produce (without system prompt prefix)
    // We can estimate by checking that our result includes enough tokens for:
    // - "user" prefix (~1 token)
    // - system prompt (~30-40 tokens)  
    // - the actual user prompt content
    
    // The system prompt alone should contribute ~30-50 tokens
    // If the bug is present, we'd see ~30-50 fewer tokens than expected
    
    // Minimum expected: query (~10 tokens) + context (~15 tokens) + formatting (~5 tokens) + system prompt (~35 tokens)
    // Buggy version would be missing ~36 tokens from "user" + system prompt
    expect(tokenCount).toBeGreaterThan(50)
  })

  test("token count increases appropriately when adding system-relevant content", () => {
    // This test verifies that the structure includes the system prompt
    // by checking that the token count scales correctly with content additions
    
    const baseQuery = "test"
    const baseContext = ""
    
    const baseCount = askQuestionInputTokenCount(baseQuery, baseContext)
    
    // Adding content to query should increase count
    const longerQuery = "test with more content words here"
    const longerCount = askQuestionInputTokenCount(longerQuery, baseContext)
    
    expect(longerCount).toBeGreaterThan(baseCount)
    
    // The difference should be substantial (more than 1-2 tokens)
    // because proper tokenization captures all the added content
    expect(longerCount - baseCount).toBeGreaterThan(5)
  })

  test("empty query with empty context still counts system prompt tokens", () => {
    // Even with empty inputs, the system prompt and user role should be counted
    const tokenCount = askQuestionInputTokenCount("", "")
    
    // Buggy code with empty query: Math.ceil(0 / 4) = 0
    // Fixed code: tokenizes "user" + system prompt + empty user prompt = ~35-40 tokens
    
    // This should definitely be more than 0 (the buggy result)
    expect(tokenCount).toBeGreaterThan(10)
  })
})
