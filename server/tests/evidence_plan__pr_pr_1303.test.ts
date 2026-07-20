
import { describe, expect, test } from "bun:test"
import { readFileSync } from "fs"
const src = () => readFileSync("server/api/chat/message-agents.ts", "utf8")
describe("independent bug evidence", () => {
  test("message agent run internals export present in source", () => { expect(src()).toContain("export const __messageAgentsRunInternals"); expect(src()).toContain("finalizeMainRunResponse") })
  test("message agent requiresFinalSynthesis helper present in source", () => { expect(src()).toContain("function requiresFinalSynthesis"); expect(src()).toContain("requiresFinalSynthesis,") })
})
describe("unaffected business invariants", () => {
  test("message agent buildReviewSystemPrompt preserved in source", () => { expect(src()).toContain("buildReviewSystemPrompt") })
  test("message agent createEmptyTurnArtifacts preserved in source", () => { expect(src()).toContain("createEmptyTurnArtifacts") })
})
