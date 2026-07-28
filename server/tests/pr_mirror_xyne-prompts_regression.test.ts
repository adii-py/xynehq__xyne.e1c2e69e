import { describe, expect, test } from "bun:test"
import { buildPiMonoSystemPrompt } from "@/api/chat/pi-mono/prompts/xyne-prompts"

// Set required env vars for test environment
process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("buildPiMonoSystemPrompt Structural Integrity (Pure Runtime Verification)", () => {
  const baseContext = {
    user: {
      email: "test@example.com",
      timeZone: "America/New_York"
    }
  } as any

  test("returns non-empty string with core identity marker", () => {
    const result = buildPiMonoSystemPrompt(baseContext, "2024-01-15")
    expect(typeof result).toBe("string")
    expect(result.length).toBeGreaterThan(100)
    expect(result).toContain("You are Xyne")
    expect(result).toContain("autonomous enterprise research agent")
  })

  test("handles unicode characters in user email and timezone", () => {
    const unicodeContext = {
      user: {
        email: "用户@例子.测试",
        timeZone: "Asia/上海"
      }
    } as any
    const result = buildPiMonoSystemPrompt(unicodeContext, "2024-06-22")
    expect(result).toContain("用户@例子.测试")
    expect(result).toContain("Asia/上海")
    expect(result).toContain("2024-06-22")
  })

  test("handles empty date string without throwing", () => {
    const result = buildPiMonoSystemPrompt(baseContext, "")
    expect(typeof result).toBe("string")
    expect(result).toContain("Current date:")
    expect(result).toContain("test@example.com")
  })

  test("contains grounding policy section present in both versions", () => {
    const result = buildPiMonoSystemPrompt(baseContext, "2024-01-15")
    expect(result).toContain("GROUNDING POLICY")
    expect(result).toContain("NO prior knowledge")
    expect(result).toContain("Never fabricate")
  })
})

describe("buildPiMonoSystemPrompt behavioral regression", () => {
  const baseContext = {
    user: {
      email: "test@example.com",
      timeZone: "UTC"
    }
  } as any

  test("includes CITATION FORMAT section with K[docId_chunkNumber] format rules", () => {
    const result = buildPiMonoSystemPrompt(baseContext, "2024-01-15")
    // This section was entirely deleted in the bug patch (lines 74-109)
    expect(result).toContain("CITATION FORMAT")
    expect(result).toContain("K[citationDocId_chunkNumber]")
    expect(result).toContain("chunk number")
    expect(result).toContain("K[5_20]")
  })

  test("includes FINAL ANSWER CHECKLIST section with verification steps", () => {
    const result = buildPiMonoSystemPrompt(baseContext, "2024-01-15")
    // This section was entirely deleted in the bug patch (lines 201-210)
    expect(result).toContain("FINAL ANSWER CHECKLIST")
    expect(result).toContain("Every factual claim has a citation")
    expect(result).toContain("K[docId_chunkNumber]")
  })

  test("includes CITATION DENSITY strict limit rules", () => {
    const result = buildPiMonoSystemPrompt(baseContext, "2024-01-15")
    // This subsection was part of the deleted CITATION FORMAT section
    expect(result).toContain("CITATION DENSITY")
    expect(result).toContain("Maximum 1-2 citations per claim")
    expect(result).toContain("NEVER attach 3 or more citations")
  })
})
