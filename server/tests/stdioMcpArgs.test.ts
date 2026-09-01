import { describe, expect, test } from "bun:test"
import { addStdioMCPConnectorSchema } from "../types"

describe("addStdioMCPConnectorSchema string args", () => {
  test("accepts a plain string and splits it into args", () => {
    const parsed = addStdioMCPConnectorSchema.parse({
      command: "npx",
      args: "serve --port 3000",
      name: "my-server",
      appType: "mcp",
    })
    expect(parsed.args).toEqual(["serve", "--port", "3000"])
  })

  test("splits string args while preserving spaces inside quotes", () => {
    const parsed = addStdioMCPConnectorSchema.parse({
      command: "npx",
      args: '--option "two words" --flag',
      name: "my-server",
      appType: "mcp",
    })
    expect(parsed.args).toEqual(["--option", "two words", "--flag"])
  })

  test("accepts an empty string as args and produces an empty array", () => {
    const parsed = addStdioMCPConnectorSchema.parse({
      command: "npx",
      args: "",
      name: "my-server",
      appType: "mcp",
    })
    expect(parsed.args).toEqual([])
  })

  test("preserves whitespace inside single-quoted arguments", () => {
    const parsed = addStdioMCPConnectorSchema.parse({
      command: "python",
      args: "run 'file with spaces.py'",
      name: "script",
      appType: "mcp",
    })
    expect(parsed.args).toEqual(["run", "file with spaces.py"])
  })
})
