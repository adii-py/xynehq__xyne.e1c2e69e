import { describe, it, expect, mock } from "bun:test"
import { installTestgenHarnessMocks } from "./_testgenHarnessMocks"
installTestgenHarnessMocks()

describe("suite_980a79", () => {
  it("f2p_d38b6b", async () => {
    const mod = await import("@/lib/sqlValidator");
    const inst = new mod.SQLValidator({});
    const blockedAst = {
      type: "select",
      columns: [{
        expr: {
          type: "function",
          name: "pg_sleep",
          args: { type: "expr_list", value: [{ type: "number", value: 1 }] },
        },
      }],
    };
    const safeAst = {
      type: "select",
      columns: [{ expr: { type: "column_ref", table: null, column: "id" } }],
    };
    const blocked = inst.validateNoBlockedFunctions(blockedAst);
    const safe = inst.validateNoBlockedFunctions(safeAst);
    expect(blocked.isValid).toBe(false);
    expect(blocked.error).toContain("pg_sleep");
    expect(safe.isValid).toBe(true);
  });
});
