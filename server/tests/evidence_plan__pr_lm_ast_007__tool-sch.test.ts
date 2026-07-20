import { describe, expect, test } from "bun:test"
import { getToolSchema } from "@/ai/tool-schemas"
import { generateToolDescriptions, getToolsByCategory, getToolSchema } from "@/api/chat/tool-schemas"

process.env.ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
process.env.SERVICE_ACCOUNT_ENCRYPTION_KEY ??= "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

describe("independent bug evidence", () => {
  test("tool schema search_knowledge_base name and input shape", () => {
    const schema = getToolSchema("search_knowledge_base")
    expect(schema?.name).toBe("search_knowledge_base")
    expect(schema?.inputSchema?.type).toBe("object")
  })

  test("tool descriptions markdown sections ordered", () => {
    const desc = generateToolDescriptions(["search_knowledge_base"])
    expect(desc.indexOf("**Description**")).toBeGreaterThan(-1)
    expect(desc.indexOf("**Category**")).toBeGreaterThan(desc.indexOf("**Description**"))
  })

  test("tool category filter returns array", () => {
    const tools = getToolsByCategory("search")
    expect(Array.isArray(tools)).toBe(true)
  })

})

describe("unaffected business invariants", () => {
  test("tool schema stable search tool shape", () => {
    const schema = getToolSchema("search_knowledge_base")
    expect(schema?.inputSchema?.type).toBe("object")
  })

  test("tool schema validateToolInput callable", () => {
    expect(typeof validateToolInput).toBe('function')
  })

})
