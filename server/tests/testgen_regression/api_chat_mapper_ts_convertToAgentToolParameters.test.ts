import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_451cd0", () => {
  it("f2p_5679f6", async () => {
    const mod = await import("@/api/chat/mapper");
    const result = mod.convertToAgentToolParameters({"name": "search", "description": "Search tool", "params": [{"name": "query", "type": "string", "required": false}]});
    expect(result).toMatchObject({"query": {"type": "string", "required": false}});
    expect(result.query.type).toEqual("string");
  });
});
