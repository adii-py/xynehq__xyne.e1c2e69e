import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("api/chat/agent-registry.ts::requiresAmbiguityResolution", () => {
  it("requiresAmbiguityResolution case 0", async () => {
    const mod = await import("@/api/chat/agent-registry");
    const result = mod.requiresAmbiguityResolution("OTHER");
    expect(result).toEqual(true);
  });
});
