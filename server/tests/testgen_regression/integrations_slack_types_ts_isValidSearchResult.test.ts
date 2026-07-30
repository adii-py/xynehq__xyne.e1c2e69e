import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("integrations/slack/types.ts::isValidSearchResult", () => {
  it("isValidSearchResult case 0", async () => {
    const mod = await import("@/integrations/slack/types");
    const result = mod.isValidSearchResult({"id": 1, "name": "test"});
    expect(result).toEqual(true);
  });
});
