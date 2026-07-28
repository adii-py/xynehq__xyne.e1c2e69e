import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_b9c06d", () => {
  it("f2p_8dcab7", async () => {
    const mod = await import("@/api/chat/pi-mono/tool-event-mapper/registry");
    const inst = new mod.ToolHandlerRegistry();
    const result = inst.has("OTHER");
    expect(result).toEqual(false);
  });
});
