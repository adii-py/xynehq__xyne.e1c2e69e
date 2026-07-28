import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_d19337", () => {
  it("f2p_a5c219", async () => {
    const mod = await import("@/integrations/slack/formatters");
    const blocks = mod.createSharedAgentResponseBlocks("user-1", "query", "answer text", []);
    expect(Array.isArray(blocks)).toBe(true);
    expect(blocks.length).toBeGreaterThan(0);
    expect(blocks[0].type).toBeDefined();
  });
});
