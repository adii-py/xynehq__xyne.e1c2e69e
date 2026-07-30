import { describe, expect, test } from "bun:test"
import { installTestgenHarnessMocks } from "./testgen_regression/_testgenHarnessMocks"

// Stub the drizzle client so importing db modules does not open a real
// connection. This does NOT stub @/db/agent or @/db/knowledgeBase, so the
// oracles below observe the real (buggy vs fixed) module behaviour.
installTestgenHarnessMocks()

describe("suite_kb1225", () => {
  test("f2p_kb_agent_module_loads", async () => {
    // Buggy tree: server/db/knowledgeBase.ts has a stray "}" (syntax error) and
    // server/db/agent.ts imports from it, so this import rejects. Fixed tree: ok.
    const mod = await import("@/db/agent")
    expect(mod).toBeDefined()
  })

  test("f2p_kb_getAgentCollectionIds_exported", async () => {
    const mod = await import("@/db/agent")
    expect(typeof (mod as Record<string, unknown>).getAgentCollectionIds).toBe(
      "function",
    )
  })

  test("f2p_kb_extracts_direct_collection_ids", async () => {
    const mod: any = await import("@/db/agent")
    const agent = {
      appIntegrations: { knowledge_base: { itemIds: ["cl-abc", "cl-def"] } },
    }
    const ids = await mod.getAgentCollectionIds({}, agent)
    expect([...ids].sort()).toEqual(["abc", "def"])
  })

  test("f2p_kb_dedupes_collection_ids", async () => {
    const mod: any = await import("@/db/agent")
    const agent = {
      appIntegrations: { knowledge_base: { itemIds: ["cl-x", "cl-x", "cl-y"] } },
    }
    const ids = await mod.getAgentCollectionIds({}, agent)
    expect([...ids].sort()).toEqual(["x", "y"])
  })
})
