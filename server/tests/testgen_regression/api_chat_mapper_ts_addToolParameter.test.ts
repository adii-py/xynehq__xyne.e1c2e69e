import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_fb0695", () => {
  it("f2p_744188", async () => {
    const mod = await import("@/api/chat/mapper");
    const result = mod.addToolParameter({"name": "search", "description": "Search tool", "params": [{"name": "query", "type": "string", "required": false}]}, {"name": "query", "type": "string", "required": false, "description": "Search query"});
    expect(result).toMatchObject({"name": "search", "description": "Search tool", "params": [{"name": "query", "type": "string", "required": false}, {"name": "query", "type": "string", "required": false, "description": "Search query"}]});
    expect(result.name).toEqual("search");
  });
});
