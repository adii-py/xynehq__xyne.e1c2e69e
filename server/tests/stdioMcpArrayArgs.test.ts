import { describe, expect, test } from "bun:test"
import { addStdioMCPConnectorSchema } from "../types"

describe("addStdioMCPConnectorSchema array args (stable)", () => {
  test("accepts array-of-strings args unchanged", () => {
    const parsed = addStdioMCPConnectorSchema.parse({
      command: "npx",
      args: ["serve", "--port", "3000"],
      name: "my-server",
      appType: "mcp",
    })
    expect(parsed.args).toEqual(["serve", "--port", "3000"])
  })

  test("accepts the full form and returns a valid connector object", () => {
    const parsed = addStdioMCPConnectorSchema.parse({
      command: "python",
      args: ["main.py"],
      name: "connector-name",
      appType: "github",
    })
    expect(parsed).toEqual({
      command: "python",
      args: ["main.py"],
      name: "connector-name",
      appType: "github",
    })
  })
})
