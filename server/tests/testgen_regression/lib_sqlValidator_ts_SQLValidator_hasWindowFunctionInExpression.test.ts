import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_b0407b", () => {
  it("f2p_0d26cb", async () => {
    const mod = await import("@/lib/sqlValidator");
    const inst = new mod.SQLValidator();
    const result = inst.hasWindowFunctionInExpression({"id": 1, "name": "integration-item", "type": {}, "left": {}, "right": {}, "operand": {}});
    expect(result).toEqual(false);
  });
});
