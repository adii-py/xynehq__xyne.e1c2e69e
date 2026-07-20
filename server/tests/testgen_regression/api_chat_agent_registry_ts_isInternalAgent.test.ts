import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/agent-registry.ts::isInternalAgent", () => {
  it("isInternalAgent case 0", async () => {
    const mod = await import("@/api/chat/agent-registry");
    const result = mod.isInternalAgent("OTHER");
    expect(result).toEqual(false);
  });
});
