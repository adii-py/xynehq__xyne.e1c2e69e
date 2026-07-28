import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_0aa113", () => {
  it("f2p_2ef55a", async () => {
    const mod = await import("@/lib/sqlValidator");
    const inst = new mod.SQLValidator();
    const result = inst.hasSubqueryInExpression({"id": 1, "name": "integration-item", "type": {}, "left": {}, "right": {}, "operand": {}});
    expect(result).toEqual(false);
  });
});
