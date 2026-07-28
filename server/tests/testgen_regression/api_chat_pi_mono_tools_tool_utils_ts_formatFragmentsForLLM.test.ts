import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_c296e0", () => {
  it("f2p_8f21a9", async () => {
    const mod = await import("@/api/chat/pi-mono/tools/tool-utils");
    const result = mod.formatFragmentsForLLM([{"id": "frag-1", "content": "fragment content", "source": "agent", "score": 1}], "OTHER", 0);
    expect(result).toEqual("");
  });
});
