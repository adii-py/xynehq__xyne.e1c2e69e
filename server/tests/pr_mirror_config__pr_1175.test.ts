import { describe, expect, test } from "bun:test"

// The bug patch rewrites server/config.ts so that:
//   * `delegationAgentic` is deleted while still referenced in the default
//     export -> the module throws `ReferenceError` on import (startup crash).
//   * the reasoning delimiters become the plain words "thinking"/"endthinking"
//     which then leak verbatim into assistant output.
// All oracles import the REAL config module (no mocks) so they observe the
// crash / leaked markers on the buggy tree and pass on the fixed tree.

describe("suite_cfg1175", () => {
  test("f2p_cfg_loads", async () => {
    const mod = await import("@/config")
    expect(mod).toBeDefined()
    expect(mod.default).toBeDefined()
    expect(typeof mod.default).toBe("object")
  })

  test("f2p_cfg_start_token", async () => {
    const mod = await import("@/config")
    const config = mod.default as Record<string, unknown>
    expect(config.StartThinkingToken).toBe("<think>")
    expect(config.StartThinkingToken).not.toBe("thinking")
  })

  test("f2p_cfg_end_token", async () => {
    const mod = await import("@/config")
    const config = mod.default as Record<string, unknown>
    expect(config.EndThinkingToken).toBe("</think>")
    expect(config.EndThinkingToken).not.toBe("endthinking")
  })

  test("f2p_cfg_delimiters_are_bracketed", async () => {
    const mod = await import("@/config")
    const config = mod.default as Record<string, string>
    const start = String(config.StartThinkingToken)
    const end = String(config.EndThinkingToken)
    // reasoning delimiters must be angle-bracket markers, never bare words
    expect(start.startsWith("<") && start.endsWith(">")).toBe(true)
    expect(end.startsWith("</") && end.endsWith(">")).toBe(true)
  })
})
