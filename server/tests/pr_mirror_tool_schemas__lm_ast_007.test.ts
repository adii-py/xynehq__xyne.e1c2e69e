import { describe, expect, test } from "bun:test"
import {
  generateToolDescriptions,
  getToolsByCategory,
  ToolCategory,
} from "@/api/chat/tool-schemas"

describe("suite_tool007", () => {
  test("f2p_category_before_description", () => {
    const desc = generateToolDescriptions(["searchGlobal"])
    const cat = desc.indexOf("**Category**")
    const des = desc.indexOf("**Description**")
    expect(cat).toBeGreaterThan(-1)
    expect(des).toBeGreaterThan(-1)
    expect(cat).toBeLessThan(des)
  })

  test("f2p_skip_unknown_tool", () => {
    expect(() =>
      generateToolDescriptions(["__nonexistent_tool_xyz__"]),
    ).not.toThrow()
  })

  test("f2p_tools_by_category_schema_filter", () => {
    const tools = getToolsByCategory(ToolCategory.Search)
    expect(tools.length).toBeGreaterThan(0)
    // fixed: filter by schema.category; buggy: filter by name substring
    expect(tools).toContain("searchGlobal")
  })
})
