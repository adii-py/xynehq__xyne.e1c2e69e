import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("integrations/slack/types.ts::validateAgents", () => {
  it("validateAgents case 0", async () => {
    const mod = await import("@/integrations/slack/types");
    const result = mod.validateAgents([{"id": "agent-1", "name": "default-agent", "description": "Default agent"}]);
    expect(result).toEqual([]);
  });
});
